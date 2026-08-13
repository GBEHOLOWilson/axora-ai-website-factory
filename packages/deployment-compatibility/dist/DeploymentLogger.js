"use strict";
/**
 * DeploymentLogger.ts
 *
 * One structured entry per readiness check — same audit-trail principle
 * as every earlier layer's logger. Injectable so a real deployment can
 * swap the console sink without touching the orchestrator.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeploymentLogger = void 0;
class DeploymentLogger {
    log(entry) {
        // eslint-disable-next-line no-console
        console.log(`[deployment-compatibility] ${entry.timestamp} project=${entry.projectId} ` +
            `readiness=${entry.readinessScore} violations=${entry.violationCount} ` +
            `decision=${entry.decision} duration=${entry.executionTime}`);
    }
}
exports.DeploymentLogger = DeploymentLogger;
