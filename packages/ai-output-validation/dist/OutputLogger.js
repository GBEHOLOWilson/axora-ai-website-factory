"use strict";
/**
 * OutputLogger.ts
 *
 * Every decision this module makes is logged as a single structured
 * entry — timestamp, project, retry count, risk score, violation count,
 * decision, duration. This is the audit trail a team would show a
 * security reviewer (or a hackathon jury) as proof the pipeline actually
 * runs, not just that it exists on paper.
 *
 * The console implementation is a sane default; any real deployment can
 * inject a different `IOutputLogger` (file, ELK, Datadog, ...) without
 * changing AIOutputValidationService.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutputLogger = void 0;
class OutputLogger {
    log(entry) {
        // eslint-disable-next-line no-console
        console.log(`[ai-output-validation] ${entry.timestamp} project=${entry.projectId} ` +
            `retry=${entry.retryCount} risk=${entry.riskScore} violations=${entry.violationCount} ` +
            `decision=${entry.decision} duration=${entry.executionTime}`);
    }
}
exports.OutputLogger = OutputLogger;
