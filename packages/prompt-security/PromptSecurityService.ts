/**
 * PromptSecurityService.ts
 *
 * Single responsibility: orchestrate the Prompt Security pipeline.
 * This is the ONLY public entry point of the module — no prompt may
 * reach the LLM without going through PromptSecurityService.evaluate().
 *
 * Flow:
 *   prompt -> analyze -> risk score -> policy thresholds -> decide
 *     PASS   -> return prompt unchanged
 *     CLEAN  -> strip dangerous fragments, re-check, decide again
 *     BLOCK  -> reject, never reaches the LLM
 *   -> log -> report -> return PromptSecurityResultDto
 *
 * All collaborators are injected through the constructor (Dependency
 * Injection): PromptSecurityService never instantiates its
 * dependencies, which keeps it fully unit-testable with mocks.
 */

import { IPromptAnalyzer, IPromptCleaner, IPromptLogger, IPromptPolicy, IPromptReport, IPromptRiskScore, IPromptSecurityService } from "./interfaces";
import {
  DetectedThreatDto,
  PromptSecurityContextDto,
  PromptSecurityResultDto,
  RiskLevel,
  SecurityStatus,
} from "./types/PromptSecurityTypes";

export class PromptSecurityService implements IPromptSecurityService {
  constructor(
    private readonly analyzer: IPromptAnalyzer,
    private readonly cleaner: IPromptCleaner,
    private readonly policy: IPromptPolicy,
    private readonly riskScoreCalculator: IPromptRiskScore,
    private readonly logger: IPromptLogger,
    private readonly reportGenerator: IPromptReport,
  ) {}

  public async evaluate(
    context: PromptSecurityContextDto,
  ): Promise<PromptSecurityResultDto> {
    const startedAt = Date.now();

    const initialThreats = this.analyzer.analyze(context.prompt);
    const thresholds = this.policy.getThresholds(context.securityPolicy);

    let status: SecurityStatus;
    let finalPrompt = context.prompt;
    let finalThreats: DetectedThreatDto[] = initialThreats;
    let riskResult = this.riskScoreCalculator.compute(initialThreats);

    if (initialThreats.length === 0 || riskResult.score < thresholds.cleanThreshold) {
      status = SecurityStatus.PASS;
    } else if (riskResult.score >= thresholds.blockThreshold) {
      status = SecurityStatus.BLOCKED;
    } else {
      // Medium-risk zone: attempt to clean, then re-evaluate.
      const { cleanPrompt, stillDangerous } = this.cleaner.clean(
        context.prompt,
        initialThreats,
      );

      if (stillDangerous) {
        status = SecurityStatus.BLOCKED;
      } else {
        const residualThreats = this.analyzer.analyze(cleanPrompt);
        const residualRisk = this.riskScoreCalculator.compute(residualThreats);

        if (residualRisk.score >= thresholds.blockThreshold) {
          status = SecurityStatus.BLOCKED;
        } else {
          status = SecurityStatus.CLEANED;
          finalPrompt = cleanPrompt;
          finalThreats = residualThreats;
          riskResult = residualRisk;
        }
      }
    }

    if (status === SecurityStatus.BLOCKED) {
      // A blocked prompt never reaches downstream stages; we keep the
      // original prompt in the result purely for audit purposes.
      finalPrompt = "";
    }

    const executionTimeMs = Date.now() - startedAt;

    const securityReport = this.reportGenerator.generate(
      finalThreats,
      riskResult.score,
      riskResult.level as RiskLevel,
      status,
    );

    this.logger.log({
      timestamp: securityReport.timestamp,
      userId: context.userId,
      projectId: context.projectId,
      riskScore: riskResult.score,
      detectedThreats: finalThreats.map((t) => t.category),
      decision: status,
      executionTimeMs,
    });

    return {
      status,
      riskScore: riskResult.score,
      riskLevel: riskResult.level,
      detectedThreats: finalThreats,
      cleanPrompt: finalPrompt,
      recommendations: securityReport.recommendations,
      executionTimeMs,
      securityReport,
    };
  }
}
