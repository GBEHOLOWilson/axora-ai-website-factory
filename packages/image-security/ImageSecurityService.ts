/**
 * ImageSecurityService.ts
 *
 * Single responsibility: orchestrate the Image Security pipeline.
 * This is the ONLY public entry point of the module — no Dockerfile
 * reaches the actual `docker build` step without going through
 * ImageSecurityService.evaluate().
 *
 * Flow:
 *   Dockerfile -> run all 4 scanners -> violations[]
 *     none / score < cleanThreshold           -> PASS
 *     any non-cleanable violation, OR
 *     score >= blockThreshold                 -> BLOCKED
 *     otherwise                               -> rewrite (sanitize) ->
 *         re-scan -> residual still risky?    -> BLOCKED
 *                                              -> CLEANED
 *   -> log -> report -> return ImageSecurityResultDto
 *
 * No RETRY here (unlike Layer 2): there is no LLM to ask for a new
 * generation at this stage — matches Layers 3 and 4.
 *
 * All collaborators are injected through the constructor (Dependency
 * Injection) — the service never instantiates its dependencies.
 */

import {
  IBaseImageScanner,
  IDockerfileLintScanner,
  IExposedPortScanner,
  IImageSecurityLogger,
  IImageSecurityPolicy,
  IImageSecurityReport,
  IImageSecurityService,
  ILayerSecretScanner,
} from "./interfaces";
import {
  DockerfileDto,
  ImageSecurityContextDto,
  ImageSecurityResultDto,
  ImageSecurityStatus,
  ImageViolationDto,
  RiskLevel,
} from "./types/ImageSecurityTypes";

const ADDITIONAL_VIOLATION_WEIGHT = 0.15;

export class ImageSecurityService implements IImageSecurityService {
  constructor(
    private readonly lintScanner: IDockerfileLintScanner,
    private readonly baseImageScanner: IBaseImageScanner,
    private readonly layerSecretScanner: ILayerSecretScanner,
    private readonly exposedPortScanner: IExposedPortScanner,
    private readonly policy: IImageSecurityPolicy,
    private readonly logger: IImageSecurityLogger,
    private readonly reportGenerator: IImageSecurityReport,
  ) {}

  public async evaluate(context: ImageSecurityContextDto): Promise<ImageSecurityResultDto> {
    const startedAt = Date.now();
    const thresholds = this.policy.getThresholds(context.securityPolicy);

    let dockerfile = context.dockerfile;
    const violations = this.runScanners(dockerfile);
    const { score, level } = this.computeRiskScore(violations);
    const hasNonCleanable = violations.some((v) => !v.cleanable);

    let status: ImageSecurityStatus;
    let sanitizedDockerfile: string | null = dockerfile.content;
    let finalViolations = violations;
    let finalScore = score;
    let finalLevel = level;

    if (violations.length === 0 || score < thresholds.cleanThreshold) {
      status = ImageSecurityStatus.PASS;
    } else if (hasNonCleanable) {
      // A non-cleanable finding (e.g. a secret in a layer, or an
      // unofficial base image) always forces BLOCKED — there is no
      // safe automatic rewrite for it, per the layer's decision table.
      // Note this is checked independently of the aggregate score: even
      // a single such finding blocks, and — symmetrically — a high
      // aggregate score made up ENTIRELY of cleanable findings (e.g.
      // root user + missing healthcheck + a sensitive exposed port)
      // must not skip the cleaning attempt just because the numbers
      // added up. Blocking a fully-fixable Dockerfile without even
      // trying to fix it would defeat the point of having a cleaner.
      status = ImageSecurityStatus.BLOCKED;
      sanitizedDockerfile = null;
    } else {
      dockerfile = this.lintScanner.sanitize(dockerfile, violations);
      dockerfile = this.baseImageScanner.sanitize(dockerfile, violations);
      dockerfile = this.exposedPortScanner.sanitize(dockerfile, violations);

      const residualViolations = this.runScanners(dockerfile);
      const residual = this.computeRiskScore(residualViolations);
      const residualNonCleanable = residualViolations.some((v) => !v.cleanable);

      if (residualNonCleanable || residual.score >= thresholds.blockThreshold) {
        status = ImageSecurityStatus.BLOCKED;
        sanitizedDockerfile = null;
        finalViolations = residualViolations;
        finalScore = residual.score;
        finalLevel = residual.level;
      } else {
        status = ImageSecurityStatus.CLEANED;
        sanitizedDockerfile = dockerfile.content;
        finalViolations = residualViolations;
        finalScore = residual.score;
        finalLevel = residual.level;
      }
    }

    const executionTimeMs = Date.now() - startedAt;

    const securityReport = this.reportGenerator.generate(finalViolations, finalScore, finalLevel, status);

    this.logger.log({
      timestamp: securityReport.timestamp,
      projectId: context.projectId,
      riskScore: finalScore,
      violations: finalViolations.map((v) => v.category),
      decision: status,
      executionTimeMs,
    });

    return {
      status,
      riskScore: finalScore,
      riskLevel: finalLevel,
      sanitizedDockerfile,
      violations: finalViolations,
      recommendations: securityReport.recommendations,
      executionTimeMs,
      securityReport,
    };
  }

  private runScanners(dockerfile: DockerfileDto): ImageViolationDto[] {
    return [
      ...this.lintScanner.scan(dockerfile),
      ...this.baseImageScanner.scan(dockerfile),
      ...this.layerSecretScanner.scan(dockerfile),
      ...this.exposedPortScanner.scan(dockerfile),
    ];
  }

  /** Same scoring philosophy as Layers 1-4: the worst violation dominates. */
  private computeRiskScore(violations: ImageViolationDto[]): { score: number; level: RiskLevel } {
    if (violations.length === 0) {
      return { score: 0, level: RiskLevel.SAFE };
    }

    const sorted = [...violations].sort((a, b) => b.severity - a.severity);
    const [worst, ...rest] = sorted;
    const additional = rest.reduce((sum, v) => sum + v.severity * ADDITIONAL_VIOLATION_WEIGHT, 0);
    const score = Math.max(0, Math.min(100, Math.round(worst.severity + additional)));

    return { score, level: ImageSecurityService.levelFor(score) };
  }

  private static levelFor(score: number): RiskLevel {
    if (score <= 20) return RiskLevel.SAFE;
    if (score <= 40) return RiskLevel.LOW;
    if (score <= 60) return RiskLevel.MEDIUM;
    if (score <= 80) return RiskLevel.HIGH;
    return RiskLevel.CRITICAL;
  }
}
