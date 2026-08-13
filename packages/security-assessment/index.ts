import { ScoreNormalizer } from "./ScoreNormalizer.js";
import { DefaultLayerWeighting } from "./LayerWeighting.js";
import { VerdictEngine } from "./VerdictEngine.js";
import { AssessmentTimelineBuilder } from "./AssessmentTimelineBuilder.js";
import { AssessmentReportRenderer } from "./AssessmentReportRenderer.js";
import { ConsoleAssessmentLogger } from "./AssessmentLogger.js";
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
export function createSecurityAssessmentService(): SecurityAssessmentService {
  const weighting = new DefaultLayerWeighting();
  const normalizer = new ScoreNormalizer(weighting);
  const verdictEngine = new VerdictEngine();
  const timelineBuilder = new AssessmentTimelineBuilder();
  const renderer = new AssessmentReportRenderer();
  const logger = new ConsoleAssessmentLogger();

  return new SecurityAssessmentService(normalizer, verdictEngine, timelineBuilder, renderer, logger);
}
