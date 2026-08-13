"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromptSecurityService = void 0;
const PromptSecurityTypes_1 = require("./types/PromptSecurityTypes");
class PromptSecurityService {
    constructor(analyzer, cleaner, policy, riskScoreCalculator, logger, reportGenerator) {
        this.analyzer = analyzer;
        this.cleaner = cleaner;
        this.policy = policy;
        this.riskScoreCalculator = riskScoreCalculator;
        this.logger = logger;
        this.reportGenerator = reportGenerator;
    }
    async evaluate(context) {
        const startedAt = Date.now();
        const initialThreats = this.analyzer.analyze(context.prompt);
        const thresholds = this.policy.getThresholds(context.securityPolicy);
        let status;
        let finalPrompt = context.prompt;
        let finalThreats = initialThreats;
        let riskResult = this.riskScoreCalculator.compute(initialThreats);
        if (initialThreats.length === 0 || riskResult.score < thresholds.cleanThreshold) {
            status = PromptSecurityTypes_1.SecurityStatus.PASS;
        }
        else if (riskResult.score >= thresholds.blockThreshold) {
            status = PromptSecurityTypes_1.SecurityStatus.BLOCKED;
        }
        else {
            // Medium-risk zone: attempt to clean, then re-evaluate.
            const { cleanPrompt, stillDangerous } = this.cleaner.clean(context.prompt, initialThreats);
            if (stillDangerous) {
                status = PromptSecurityTypes_1.SecurityStatus.BLOCKED;
            }
            else {
                const residualThreats = this.analyzer.analyze(cleanPrompt);
                const residualRisk = this.riskScoreCalculator.compute(residualThreats);
                if (residualRisk.score >= thresholds.blockThreshold) {
                    status = PromptSecurityTypes_1.SecurityStatus.BLOCKED;
                }
                else {
                    status = PromptSecurityTypes_1.SecurityStatus.CLEANED;
                    finalPrompt = cleanPrompt;
                    finalThreats = residualThreats;
                    riskResult = residualRisk;
                }
            }
        }
        if (status === PromptSecurityTypes_1.SecurityStatus.BLOCKED) {
            // A blocked prompt never reaches downstream stages; we keep the
            // original prompt in the result purely for audit purposes.
            finalPrompt = "";
        }
        const executionTimeMs = Date.now() - startedAt;
        const securityReport = this.reportGenerator.generate(finalThreats, riskResult.score, riskResult.level, status);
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
exports.PromptSecurityService = PromptSecurityService;
