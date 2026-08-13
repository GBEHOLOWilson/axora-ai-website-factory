"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScoreNormalizer = void 0;
/**
 * ScoreNormalizer — single responsibility: make every layer speak the same language (risk).
 *
 * Six of the seven upstream layers already report risk (0-100, higher = more dangerous).
 * DeploymentCompatibility (Layer 6) instead reports readiness (0-100, higher = better
 * prepared) — a 96% readiness score is *good news*, not a near-maximum risk. This class
 * is the only place in the whole aggregator allowed to know that distinction; every other
 * module downstream (LayerWeighting, VerdictEngine, the report renderer) only ever sees
 * a normalized risk value and can treat all seven layers uniformly.
 *
 * Normalization rule: normalizedRisk = scoreKind === "READINESS" ? (100 - score) : score,
 * clamped to [0, 100].
 */
class ScoreNormalizer {
    weighting;
    constructor(weighting) {
        this.weighting = weighting;
    }
    normalize(result) {
        const clamped = Math.min(100, Math.max(0, result.score));
        const normalizedRisk = result.scoreKind === "READINESS" ? 100 - clamped : clamped;
        const weight = this.weighting.weightFor(result.layer);
        const weightedRisk = Math.min(100, normalizedRisk * weight);
        return {
            layer: result.layer,
            status: result.status,
            rawScore: result.score,
            scoreKind: result.scoreKind,
            normalizedRisk,
            weight,
            weightedRisk,
        };
    }
    normalizeAll(results) {
        return results.map((r) => this.normalize(r));
    }
}
exports.ScoreNormalizer = ScoreNormalizer;
