import type { SecurityAssessmentReportData } from "./types/index.js";
import type { IAssessmentReportRenderer } from "./interfaces/index.js";
/**
 * AssessmentReportRenderer — single responsibility: turn the structured report data into
 * a Markdown document suitable for a pitch appendix or a coach review. The JSON form is
 * simply the SecurityAssessmentReportData object itself (see SecurityAssessmentService) —
 * no separate renderer is needed for that; only presentation formats need one.
 */
export declare class AssessmentReportRenderer implements IAssessmentReportRenderer {
    renderMarkdown(data: SecurityAssessmentReportData): string;
}
