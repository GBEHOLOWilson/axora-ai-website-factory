import type { LayerName, SecurityAssessmentReportData } from "../types/index.js";
/** Injectable weighting policy — how much each layer's risk counts in the global score. */
export interface ILayerWeighting {
    weightFor(layer: LayerName): number;
}
/** Renders the final report in a given format. Markdown is implemented; JSON is the raw object itself. */
export interface IAssessmentReportRenderer {
    renderMarkdown(data: SecurityAssessmentReportData): string;
}
/** Structured logger, injectable so tests can capture output instead of hitting stdout. */
export interface IAssessmentLogger {
    log(entry: {
        timestamp: string;
        projectId: string;
        verdict: string;
        globalRiskScore: number;
        blockingLayers: LayerName[];
        executionTimeMs: number;
    }): void;
}
