import { BuildScriptScanner } from './BuildScriptScanner';
import { computeRiskScore } from './BuildSecurityUtils';
import { BuildSecurityLogger } from './BuildSecurityLogger';
import { BuildSecurityPolicy } from './BuildSecurityPolicy';
import { BuildSecurityReport } from './BuildSecurityReport';
import { ClientSecretExposureScanner } from './ClientSecretExposureScanner';
import { DependencyVulnerabilityScanner } from './DependencyVulnerabilityScanner';
import { IBuildSecurityLogger, IBuildSecurityPolicy, IBuildSecurityReport, IBuildSecurityService, IScanner } from './interfaces';
import { LockfileIntegrityScanner } from './LockfileIntegrityScanner';
import { SupplyChainScriptScanner } from './SupplyChainScriptScanner';
import { BuildSecurityInput, BuildSecurityOutput, Violation } from './types';

/**
 * Layer 4 orchestrator: Build Security.
 *
 * Code Security (code source audité)
 *    ↓
 * Build Security  ← you are here
 *    ↓
 * Image Security (Docker/Trivy)
 *
 * Runs every scanner independently (each has a single responsibility), merges their violations,
 * asks the policy for a PASS/CLEANED/BLOCKED decision, logs the run, and produces a report.
 * Scanners are injected so each can be unit-tested in isolation and swapped (e.g. a real
 * OSV.dev-backed DependencyVulnerabilityScanner in production) without touching this class.
 */
export class BuildSecurityService implements IBuildSecurityService {
  private readonly scanners: IScanner[];

  constructor(
    scanners?: IScanner[],
    private readonly policy: IBuildSecurityPolicy = new BuildSecurityPolicy(),
    private readonly logger: IBuildSecurityLogger = new BuildSecurityLogger(),
    private readonly report: IBuildSecurityReport = new BuildSecurityReport(),
  ) {
    this.scanners = scanners ?? [
      new DependencyVulnerabilityScanner(),
      new SupplyChainScriptScanner(),
      new ClientSecretExposureScanner(),
      new BuildScriptScanner(),
      new LockfileIntegrityScanner(),
    ];
  }

  public analyze(input: BuildSecurityInput): BuildSecurityOutput {
    const start = Date.now();

    const violations: Violation[] = this.scanners.flatMap(
      (scanner) => scanner.scan(input.files, input.projectContext, input.lockfiles).violations,
    );

    const status = this.policy.computeStatus(violations, input.securityPolicy);
    const riskScore = computeRiskScore(violations);
    const recommendations = this.buildRecommendations(violations);
    const executionTime = Date.now() - start;

    const securityReport = this.report.generate({
      status,
      riskScore,
      violations,
      recommendations,
      executionTime,
      projectId: input.projectContext.projectId,
    });

    this.logger.log({
      timestamp: new Date().toISOString(),
      userId: input.projectContext.userId,
      projectId: input.projectContext.projectId,
      riskScore,
      detectedViolations: violations.length,
      decision: status,
      executionDuration: executionTime,
    });

    return {
      status,
      riskScore,
      violations,
      recommendations,
      executionTime,
      securityReport,
    };
  }

  private buildRecommendations(violations: Violation[]): string[] {
    const unique = new Map<string, string>();
    violations.forEach((v) => unique.set(`${v.scanner}:${v.recommendation}`, v.recommendation));
    return Array.from(unique.values());
  }
}
