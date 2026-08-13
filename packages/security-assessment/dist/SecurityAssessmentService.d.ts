import type { SecurityAssessmentInput, SecurityAssessmentResult } from "./types/index.js";
import { ScoreNormalizer } from "./ScoreNormalizer.js";
import { VerdictEngine } from "./VerdictEngine.js";
import { AssessmentTimelineBuilder } from "./AssessmentTimelineBuilder.js";
import type { IAssessmentReportRenderer, IAssessmentLogger } from "./interfaces/index.js";
/**
 * SecurityAssessmentService — Layer 8 orchestrator.
 *
 * Performs no scanning of its own. Consumes the seven upstream layer results (each already
 * conforming to their own Common Security Contract) and produces:
 *   - a single normalized global risk score (dominant-severity philosophy, consistent with
 *     every scanner in Layers 1-7: the worst layer dominates, the rest each contribute a
 *     smaller, weighted amount — so one catastrophic layer can never be diluted into a
 *     falsely reassuring average),
 *   - a final GO / GO_WITH_WARNINGS / NO_GO verdict,
 *   - a readable timeline, and
 *   - a Markdown report ready for the pitch appendix.
 */
export declare class SecurityAssessmentService {
    private readonly renderer;
    private readonly logger;
    private readonly now;
    /** Same dominant-severity weighting used within every individual layer's own risk score. */
    private static readonly SECONDARY_CONTRIBUTION_FACTOR;
    private readonly normalizer;
    private readonly verdictEngine;
    private readonly timelineBuilder;
    constructor(normalizer: ScoreNormalizer, verdictEngine: VerdictEngine, timelineBuilder: AssessmentTimelineBuilder, renderer: IAssessmentReportRenderer, logger: IAssessmentLogger, now?: () => number);
    assess(input: SecurityAssessmentInput): SecurityAssessmentResult;
    /**
     * Dominant-severity aggregation, applied one level up from where every individual
     * scanner already applies it: the single worst-weighted layer sets the floor, every
     * other layer only nudges the score up a little further.
     */
    private computeGlobalRiskScore;
}
