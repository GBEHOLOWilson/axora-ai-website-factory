import { SecurityAssessmentService } from "./SecurityAssessmentService.js";
export * from "./types/index.js";
export * from "./interfaces/index.js";
export { ScoreNormalizer } from "./ScoreNormalizer.js";
export { DefaultLayerWeighting } from "./LayerWeighting.js";
export { VerdictEngine } from "./VerdictEngine.js";
export { AssessmentTimelineBuilder } from "./AssessmentTimelineBuilder.js";
export { AssessmentReportRenderer } from "./AssessmentReportRenderer.js";
export { ConsoleAssessmentLogger } from "./AssessmentLogger.js";
export { SecurityAssessmentService } from "./SecurityAssessmentService.js";
/**
 * Default factory wiring the standard DI graph. Every collaborator is swappable —
 * e.g. inject a different ILayerWeighting to tune scoring policy per hackathon phase,
 * or a JSON/PDF-backed IAssessmentReportRenderer for a different pitch format —
 * without touching SecurityAssessmentService itself.
 */
export declare function createSecurityAssessmentService(): SecurityAssessmentService;
