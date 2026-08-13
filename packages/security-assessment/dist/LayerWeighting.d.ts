import type { LayerName } from "./types/index.js";
import type { ILayerWeighting } from "./interfaces/index.js";
/**
 * LayerWeighting — single responsibility: how much each layer's normalized risk counts
 * toward the global score. This encodes a real security judgment: a problem caught at the
 * very first gate (Prompt Security — nothing downstream has run yet, so an unresolved
 * issue here means everything after it is built on an unsafe foundation) matters more to
 * the *overall* posture than the same risk value surviving in a later, narrower-scope layer.
 *
 * Weights are relative, not percentages — DominantContribution scoring (see VerdictEngine /
 * SecurityAssessmentService) already handles clamping to [0, 100].
 */
export declare class DefaultLayerWeighting implements ILayerWeighting {
    private static readonly WEIGHTS;
    weightFor(layer: LayerName): number;
}
