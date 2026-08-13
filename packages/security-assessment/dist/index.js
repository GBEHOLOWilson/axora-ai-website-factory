"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SecurityAssessmentService = exports.ConsoleAssessmentLogger = exports.AssessmentReportRenderer = exports.AssessmentTimelineBuilder = exports.VerdictEngine = exports.DefaultLayerWeighting = exports.ScoreNormalizer = void 0;
exports.createSecurityAssessmentService = createSecurityAssessmentService;
const ScoreNormalizer_js_1 = require("./ScoreNormalizer.js");
const LayerWeighting_js_1 = require("./LayerWeighting.js");
const VerdictEngine_js_1 = require("./VerdictEngine.js");
const AssessmentTimelineBuilder_js_1 = require("./AssessmentTimelineBuilder.js");
const AssessmentReportRenderer_js_1 = require("./AssessmentReportRenderer.js");
const AssessmentLogger_js_1 = require("./AssessmentLogger.js");
const SecurityAssessmentService_js_1 = require("./SecurityAssessmentService.js");
__exportStar(require("./types/index.js"), exports);
__exportStar(require("./interfaces/index.js"), exports);
var ScoreNormalizer_js_2 = require("./ScoreNormalizer.js");
Object.defineProperty(exports, "ScoreNormalizer", { enumerable: true, get: function () { return ScoreNormalizer_js_2.ScoreNormalizer; } });
var LayerWeighting_js_2 = require("./LayerWeighting.js");
Object.defineProperty(exports, "DefaultLayerWeighting", { enumerable: true, get: function () { return LayerWeighting_js_2.DefaultLayerWeighting; } });
var VerdictEngine_js_2 = require("./VerdictEngine.js");
Object.defineProperty(exports, "VerdictEngine", { enumerable: true, get: function () { return VerdictEngine_js_2.VerdictEngine; } });
var AssessmentTimelineBuilder_js_2 = require("./AssessmentTimelineBuilder.js");
Object.defineProperty(exports, "AssessmentTimelineBuilder", { enumerable: true, get: function () { return AssessmentTimelineBuilder_js_2.AssessmentTimelineBuilder; } });
var AssessmentReportRenderer_js_2 = require("./AssessmentReportRenderer.js");
Object.defineProperty(exports, "AssessmentReportRenderer", { enumerable: true, get: function () { return AssessmentReportRenderer_js_2.AssessmentReportRenderer; } });
var AssessmentLogger_js_2 = require("./AssessmentLogger.js");
Object.defineProperty(exports, "ConsoleAssessmentLogger", { enumerable: true, get: function () { return AssessmentLogger_js_2.ConsoleAssessmentLogger; } });
var SecurityAssessmentService_js_2 = require("./SecurityAssessmentService.js");
Object.defineProperty(exports, "SecurityAssessmentService", { enumerable: true, get: function () { return SecurityAssessmentService_js_2.SecurityAssessmentService; } });
/**
 * Default factory wiring the standard DI graph. Every collaborator is swappable —
 * e.g. inject a different ILayerWeighting to tune scoring policy per hackathon phase,
 * or a JSON/PDF-backed IAssessmentReportRenderer for a different pitch format —
 * without touching SecurityAssessmentService itself.
 */
function createSecurityAssessmentService() {
    const weighting = new LayerWeighting_js_1.DefaultLayerWeighting();
    const normalizer = new ScoreNormalizer_js_1.ScoreNormalizer(weighting);
    const verdictEngine = new VerdictEngine_js_1.VerdictEngine();
    const timelineBuilder = new AssessmentTimelineBuilder_js_1.AssessmentTimelineBuilder();
    const renderer = new AssessmentReportRenderer_js_1.AssessmentReportRenderer();
    const logger = new AssessmentLogger_js_1.ConsoleAssessmentLogger();
    return new SecurityAssessmentService_js_1.SecurityAssessmentService(normalizer, verdictEngine, timelineBuilder, renderer, logger);
}
