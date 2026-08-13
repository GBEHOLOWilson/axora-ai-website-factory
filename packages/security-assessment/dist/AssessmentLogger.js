"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConsoleAssessmentLogger = void 0;
/**
 * AssessmentLogger — single responsibility: emit one structured line per assessment run.
 * Kept behind IAssessmentLogger so tests inject a capturing stub instead of writing to stdout.
 */
class ConsoleAssessmentLogger {
    log(entry) {
        // eslint-disable-next-line no-console
        console.log(`[SecurityAssessment] ${entry.timestamp} project=${entry.projectId} ` +
            `verdict=${entry.verdict} globalRiskScore=${entry.globalRiskScore} ` +
            `blockingLayers=${entry.blockingLayers.join("|") || "none"} ` +
            `executionTimeMs=${entry.executionTimeMs}`);
    }
}
exports.ConsoleAssessmentLogger = ConsoleAssessmentLogger;
