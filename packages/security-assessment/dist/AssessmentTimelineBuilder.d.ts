import type { TimelineEntry, UpstreamLayerResult } from "./types/index.js";
/**
 * AssessmentTimelineBuilder — single responsibility: turn raw per-layer violation lists
 * into a chronology a human (coach, jury, teammate) can read in ten seconds per layer.
 *
 * This is the piece that answers "garder une preuve simple" from the DevSecOps guide at
 * the aggregate level: not just a score, but what was found, what got fixed automatically,
 * and what is still outstanding — per layer, in pipeline order.
 */
export declare class AssessmentTimelineBuilder {
    build(results: UpstreamLayerResult[]): TimelineEntry[];
    private summarize;
}
