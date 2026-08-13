"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SecurityAssessmentService = void 0;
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
class SecurityAssessmentService {
    renderer;
    logger;
    now;
    /** Same dominant-severity weighting used within every individual layer's own risk score. */
    static SECONDARY_CONTRIBUTION_FACTOR = 0.15;
    normalizer;
    verdictEngine;
    timelineBuilder;
    constructor(normalizer, verdictEngine, timelineBuilder, renderer, logger, now = () => Date.now()) {
        this.renderer = renderer;
        this.logger = logger;
        this.now = now;
        this.normalizer = normalizer;
        this.verdictEngine = verdictEngine;
        this.timelineBuilder = timelineBuilder;
    }
    assess(input) {
        const startedAt = this.now();
        const normalized = this.normalizer.normalizeAll(input.layerResults);
        const globalRiskScore = this.computeGlobalRiskScore(normalized);
        const { verdict, blockingLayers } = this.verdictEngine.decide({
            normalized,
            rawResults: input.layerResults,
        });
        const timeline = this.timelineBuilder.build(input.layerResults);
        const totalViolations = timeline.reduce((sum, t) => sum + t.violationsFound, 0);
        const autoFixedCount = timeline.reduce((sum, t) => sum + t.violationsAutoFixed, 0);
        const remainingCount = timeline.reduce((sum, t) => sum + t.violationsRemaining, 0);
        const generatedAt = new Date().toISOString();
        const report = {
            title: "Security Assessment Report",
            projectId: input.context.projectId,
            verdict,
            globalRiskScore,
            blockingLayers,
            totalViolations,
            autoFixedCount,
            remainingCount,
            timeline,
            generatedAt,
        };
        const layerResults = normalized.map((n) => {
            const base = {
                layer: n.layer,
                status: n.status,
                score: n.rawScore,
                scoreKind: n.scoreKind,
            };
            return n.scoreKind === "READINESS" ? { ...base, normalizedRisk: n.normalizedRisk } : base;
        });
        const executionTimeMs = Math.max(0, this.now() - startedAt);
        this.logger.log({
            timestamp: generatedAt,
            projectId: input.context.projectId,
            verdict,
            globalRiskScore,
            blockingLayers,
            executionTimeMs,
        });
        return {
            verdict,
            globalRiskScore,
            layerResults,
            blockingLayers,
            totalViolations,
            autoFixedCount,
            remainingCount,
            timeline,
            executionTimeMs,
            report,
            reportMarkdown: this.renderer.renderMarkdown(report),
        };
    }
    /**
     * Dominant-severity aggregation, applied one level up from where every individual
     * scanner already applies it: the single worst-weighted layer sets the floor, every
     * other layer only nudges the score up a little further.
     */
    computeGlobalRiskScore(normalized) {
        if (normalized.length === 0) {
            return 0;
        }
        const sorted = [...normalized].sort((a, b) => b.weightedRisk - a.weightedRisk);
        const dominant = sorted[0].weightedRisk;
        const secondaryContribution = sorted
            .slice(1)
            .reduce((sum, n) => sum + n.weightedRisk * SecurityAssessmentService.SECONDARY_CONTRIBUTION_FACTOR, 0);
        return Math.round(Math.min(100, Math.max(0, dominant + secondaryContribution)));
    }
}
exports.SecurityAssessmentService = SecurityAssessmentService;
