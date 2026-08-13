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
import { PromptSecurityContextDto, PromptSecurityResultDto } from "./types/PromptSecurityTypes";
export declare class PromptSecurityService implements IPromptSecurityService {
    private readonly analyzer;
    private readonly cleaner;
    private readonly policy;
    private readonly riskScoreCalculator;
    private readonly logger;
    private readonly reportGenerator;
    constructor(analyzer: IPromptAnalyzer, cleaner: IPromptCleaner, policy: IPromptPolicy, riskScoreCalculator: IPromptRiskScore, logger: IPromptLogger, reportGenerator: IPromptReport);
    evaluate(context: PromptSecurityContextDto): Promise<PromptSecurityResultDto>;
}
