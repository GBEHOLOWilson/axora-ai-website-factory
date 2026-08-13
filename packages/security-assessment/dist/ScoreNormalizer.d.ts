import type { UpstreamLayerResult, NormalizedLayerResult } from "./types/index.js";
import type { ILayerWeighting } from "./interfaces/index.js";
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
export declare class ScoreNormalizer {
    private readonly weighting;
    constructor(weighting: ILayerWeighting);
    normalize(result: UpstreamLayerResult): NormalizedLayerResult;
    normalizeAll(results: UpstreamLayerResult[]): NormalizedLayerResult[];
}
