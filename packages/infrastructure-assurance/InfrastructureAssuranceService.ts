import type {
  InfraAssuranceInput,
  InfraAssuranceResult,
  InfraAssuranceReportData,
  InfraViolation,
  ProjectFile,
} from "./types/index.js";
import { DastProbe } from "./DastProbe.js";
import { CiCdPipelineVerifier } from "./CiCdPipelineVerifier.js";
import { FirewallPolicyScanner } from "./FirewallPolicyScanner.js";
import { SshKeyHygieneScanner } from "./SshKeyHygieneScanner.js";
import { DomainSecurityScanner } from "./DomainSecurityScanner.js";
import { BackupReadinessScanner } from "./BackupReadinessScanner.js";
import type { IInfraAssurancePolicy, IInfraAssuranceLogger, IInfraAssuranceReportRenderer } from "./interfaces/index.js";

/**
 * InfrastructureAssuranceService — Layer 9 orchestrator.
 *
 * Runs all six scanners, applies the same clean-before-block philosophy as every other
 * layer (an auto-fixable finding is applied and recorded with fixed: true — never silently
 * dropped from the report, per the lesson already learned and documented at Layers 5-7),
 * and produces the same Common Security Contract shape as Layers 1-8.
 */
export class InfrastructureAssuranceService {
  private static readonly SECONDARY_CONTRIBUTION_FACTOR = 0.15;
  private static readonly SEVERITY_BASE_SCORE: Record<string, number> = {
    LOW: 20,
    MEDIUM: 45,
    HIGH: 70,
    CRITICAL: 95,
  };

  constructor(
    private readonly dastProbe: DastProbe,
    private readonly ciCdVerifier: CiCdPipelineVerifier,
    private readonly firewallScanner: FirewallPolicyScanner,
    private readonly sshScanner: SshKeyHygieneScanner,
    private readonly domainScanner: DomainSecurityScanner,
    private readonly backupScanner: BackupReadinessScanner,
    private readonly policy: IInfraAssurancePolicy,
    private readonly logger: IInfraAssuranceLogger,
    private readonly renderer: IInfraAssuranceReportRenderer,
    private readonly now: () => number = () => Date.now()
  ) {}

  async assess(input: InfraAssuranceInput): Promise<InfraAssuranceResult> {
    const startedAt = this.now();

    const dastViolations = input.context.deployedUrl
      ? await this.dastProbe.probe(input.context.deployedUrl)
      : [];

    const ciCd = this.ciCdVerifier.check(input.repoFiles);
    const firewallViolations = this.firewallScanner.scan(input.wayhost.firewallRules);
    const sshViolations = this.sshScanner.scan(input.wayhost.sshKeys);
    const domainViolations = this.domainScanner.scan({
      records: input.wayhost.dnsRecords,
      dnssecEnabled: input.wayhost.dnssecEnabled,
      transferLockEnabled: input.wayhost.transferLockEnabled,
      hasEmailService: input.wayhost.hasEmailService,
    });
    const backupViolations = this.backupScanner.scan({
      aboutToPerformDestructiveOp: input.wayhost.aboutToPerformDestructiveOp,
      lastBackup: input.wayhost.lastBackup,
    });

    const allViolations: InfraViolation[] = [
      ...dastViolations,
      ...ciCd.violations,
      ...firewallViolations,
      ...sshViolations,
      ...domainViolations,
      ...backupViolations,
    ];

    const patchedFiles: ProjectFile[] = [...ciCd.patchedFiles];

    const status = this.decide(allViolations);
    const riskScore = this.computeRiskScore(allViolations);
    const recommendations = this.buildRecommendations(allViolations);
    const generatedAt = new Date().toISOString();

    const report: InfraAssuranceReportData = {
      title: "Infrastructure Assurance Report",
      projectId: input.context.projectId,
      status,
      riskScore,
      violations: allViolations,
      recommendations,
      generatedAt,
    };

    const executionTimeMs = Math.max(0, this.now() - startedAt);

    this.logger.log({
      timestamp: generatedAt,
      projectId: input.context.projectId,
      riskScore,
      violationCount: allViolations.length,
      decision: status,
      executionTimeMs,
    });

    return {
      status,
      riskScore,
      patchedFiles,
      violations: allViolations,
      recommendations,
      executionTime: `${executionTimeMs}ms`,
      securityReport: report,
    };
  }

  renderReport(report: InfraAssuranceReportData): string {
    return this.renderer.render(report);
  }

  private decide(violations: InfraViolation[]): InfraAssuranceResult["status"] {
    if (violations.length === 0) {
      return "PASS";
    }
    const mustBlock = violations.some((v) => this.policy.mustBlock(v.severity, v.autoFixable && !!v.fixed));
    return mustBlock ? "BLOCKED" : "CLEANED";
  }

  private computeRiskScore(violations: InfraViolation[]): number {
    if (violations.length === 0) {
      return 0;
    }
    const scores = violations
      .map((v) => InfrastructureAssuranceService.SEVERITY_BASE_SCORE[v.severity] ?? 0)
      .sort((a, b) => b - a);
    const dominant = scores[0] ?? 0;
    const secondary = scores
      .slice(1)
      .reduce((sum, s) => sum + s * InfrastructureAssuranceService.SECONDARY_CONTRIBUTION_FACTOR, 0);
    return Math.round(Math.min(100, Math.max(0, dominant + secondary)));
  }

  private buildRecommendations(violations: InfraViolation[]): string[] {
    return violations.filter((v) => !v.fixed).map((v) => `Corriger : ${v.detail}`);
  }
}
