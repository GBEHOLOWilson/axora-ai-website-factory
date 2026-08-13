import type { LayerName, NormalizedLayerResult, UpstreamLayerResult, Verdict } from "./types/index.js";

export interface VerdictInput {
  readonly normalized: NormalizedLayerResult[];
  readonly rawResults: UpstreamLayerResult[];
}

export interface VerdictOutcome {
  readonly verdict: Verdict;
  readonly blockingLayers: LayerName[];
}

/**
 * VerdictEngine — single responsibility: turn per-layer statuses into one final call.
 *
 * Rules (deliberately simple — this is the layer a jury member will ask about first,
 * so it must be explainable in one sentence, not just "a score"):
 *
 *   NO_GO             — at least one layer is BLOCKED (or an unresolved RETRY, which this
 *                        aggregator treats as BLOCKED: the upstream pipeline never concluded).
 *   GO_WITH_WARNINGS  — no layer is BLOCKED, but at least one violation across all layers
 *                        was found and NOT auto-fixed (still outstanding).
 *   GO                — no layer is BLOCKED, and every violation found was auto-fixed
 *                        (or there were no violations at all).
 *
 * A high global risk score alone never triggers NO_GO by itself — a NO_GO must always be
 * traceable to a specific blocking layer, otherwise the verdict is unexplainable at the pitch.
 */
export class VerdictEngine {
  decide(input: VerdictInput): VerdictOutcome {
    const blockingLayers: LayerName[] = input.rawResults
      .filter((r) => r.status === "BLOCKED" || r.status === "RETRY")
      .map((r) => r.layer);

    if (blockingLayers.length > 0) {
      return { verdict: "NO_GO", blockingLayers };
    }

    const hasOutstandingViolation = input.rawResults.some((r) =>
      r.violations.some((v) => !v.fixed)
    );

    return {
      verdict: hasOutstandingViolation ? "GO_WITH_WARNINGS" : "GO",
      blockingLayers: [],
    };
  }
}
