/**
 * DeploymentCompatibilityService.ts
 *
 * Orchestrator for Layer 6. Runs after Image Security, before Runtime
 * Security.
 *
 * Pipeline:
 *   Node Version → Env Variable → Build/Start Script → Static Asset
 *   → Port Configuration → Export Mode → decide
 *
 * DECISION LOGIC — DELIBERATELY DIFFERENT FROM THE RISK-SCORING LAYERS:
 *
 * Layer 5 (Image Security) shipped a bug where the orchestrator blocked
 * a Dockerfile purely because the *aggregate* risk score crossed the
 * policy threshold, even though every individual violation was
 * cleanable. This layer is built to never repeat that mistake: status
 * is NOT_READY only when a genuinely structural violation exists — one
 * that is both `fixable: false` AND severity MEDIUM or above. A LOW-
 * severity, non-fixable finding (e.g. "this static project would be
 * cheaper on Wayhost's static offer") is informational and never blocks
 * by itself. The readinessScore is otherwise informational (it feeds the
 * report and the jury-facing percentage), never a blocking gate on its
 * own. Ten fixable issues combined can drag the score down without ever
 * forcing NOT_READY — because "ten small, correctable things" is a
 * fundamentally different situation from "one thing that requires a
 * human decision".
 */

import type {
  IBuildStartScriptScanner,
  IDeploymentCompatibilityService,
  IDeploymentLogger,
  IDeploymentReportGenerator,
  IEnvironmentVariableScanner,
  IExportModeScanner,
  INodeVersionScanner,
  IPortConfigurationScanner,
  IStaticAssetScanner,
} from "./interfaces";
import type {
  DeploymentCompatibilityInput,
  DeploymentCompatibilityResult,
  DeploymentProject,
  DeploymentStatus,
  DeploymentViolation,
  DeploymentViolationCategory,
  Severity,
} from "./types";

const SEVERITY_WEIGHT: Record<Severity, number> = {
  LOW: 15,
  MEDIUM: 40,
  HIGH: 65,
  CRITICAL: 90,
};

/**
 * Inverted mirror of the risk-score algorithm used in Layers 1-5: there,
 * `score = highest + 0.15 * sum(rest)`, clamped to [0, 100], where higher
 * means more dangerous. Here we start from a perfect 100 and subtract
 * the same weighted total, so higher still means "better" — just on the
 * readiness axis instead of the risk axis.
 */
function calculateReadinessScore(violations: DeploymentViolation[]): number {
  if (violations.length === 0) return 100;
  const weights = violations.map((v) => SEVERITY_WEIGHT[v.severity]).sort((a, b) => b - a);
  const [highest, ...rest] = weights;
  const penalty = (highest ?? 0) + rest.reduce((sum, w) => sum + w * 0.15, 0);
  return Math.max(0, Math.min(100, Math.round(100 - penalty)));
}

const RECOMMENDATION_BY_CATEGORY: Record<DeploymentViolationCategory, string> = {
  NODE_VERSION_UNSUPPORTED: "Declare (or update) engines.node in package.json to a version Wayhost currently supports.",
  MISSING_ENV_VAR: "A placeholder was added to .env — replace CHANGE_ME with the real value before going live.",
  MISSING_BUILD_SCRIPT: 'Add a working "build" script to package.json — this cannot be auto-generated safely.',
  MISSING_START_SCRIPT: 'Add a working "start" script to package.json — this cannot be auto-generated safely.',
  BROKEN_ASSET_REFERENCE: "Regenerate or upload the missing asset, or remove the dangling reference.",
  PORT_MISMATCH: "Verify the listening port was rewritten correctly in every entry point.",
  EXPORT_MODE_MISMATCH: "Reconcile the rendering mode with the selected Wayhost offer before deploying.",
};

function buildRecommendations(violations: DeploymentViolation[]): string[] {
  const recommendations = new Set<string>();
  for (const v of violations) recommendations.add(RECOMMENDATION_BY_CATEGORY[v.category]);
  return Array.from(recommendations);
}

export class DeploymentCompatibilityService implements IDeploymentCompatibilityService {
  constructor(
    private readonly nodeVersionScanner: INodeVersionScanner,
    private readonly environmentVariableScanner: IEnvironmentVariableScanner,
    private readonly buildStartScriptScanner: IBuildStartScriptScanner,
    private readonly staticAssetScanner: IStaticAssetScanner,
    private readonly portConfigurationScanner: IPortConfigurationScanner,
    private readonly exportModeScanner: IExportModeScanner,
    private readonly logger: IDeploymentLogger,
    private readonly reportGenerator: IDeploymentReportGenerator,
  ) {}

  async check(input: DeploymentCompatibilityInput): Promise<DeploymentCompatibilityResult> {
    const startedAt = process.hrtime.bigint();

    let workingProject: DeploymentProject = input.project;
    const allViolations: DeploymentViolation[] = [];

    allViolations.push(...this.nodeVersionScanner.scan(workingProject, input.supportedNodeVersions).violations);

    const envResult = this.environmentVariableScanner.scan(workingProject);
    allViolations.push(...envResult.violations);
    workingProject = envResult.project;

    allViolations.push(...this.buildStartScriptScanner.scan(workingProject).violations);
    allViolations.push(...this.staticAssetScanner.scan(workingProject).violations);

    const portResult = this.portConfigurationScanner.scan(workingProject, input.declaredPort, input.wayhostOffer);
    allViolations.push(...portResult.violations);
    workingProject = portResult.project;

    allViolations.push(...this.exportModeScanner.scan(workingProject, input.wayhostOffer).violations);

    const readinessScore = calculateReadinessScore(allViolations);
    // A LOW-severity, non-fixable finding (e.g. "this static project would
    // be cheaper on a static offer") is informational — it never blocks on
    // its own. Only a genuinely structural issue (MEDIUM and above, and
    // not auto-correctable) forces NOT_READY.
    const hasNonFixableViolation = allViolations.some((v) => !v.fixable && v.severity !== "LOW");

    let status: DeploymentStatus;
    if (hasNonFixableViolation) {
      status = "NOT_READY";
    } else if (allViolations.length > 0) {
      status = "FIXABLE";
    } else {
      status = "READY";
    }

    const recommendations = buildRecommendations(allViolations);
    const executionTimeMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const executionTime = `${executionTimeMs.toFixed(2)}ms`;
    const readinessReport = this.reportGenerator.generate(status, readinessScore, allViolations, recommendations);

    this.logger.log({
      timestamp: new Date().toISOString(),
      projectId: input.projectContext.projectId,
      readinessScore,
      violationCount: allViolations.length,
      decision: status,
      executionTime,
    });

    return {
      status,
      readinessScore,
      sanitizedProject: status === "NOT_READY" ? null : workingProject,
      violations: allViolations,
      recommendations,
      executionTime,
      readinessReport,
    };
  }
}
