"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuntimeSecurityLogger = void 0;
/**
 * RuntimeSecurityLogger.ts
 *
 * Emits one structured entry per run, same shape and intent as the
 * loggers in Layers 1-6.
 */
class RuntimeSecurityLogger {
    entries = [];
    log(projectId, riskScore, violations, decision, executionTimeMs) {
        const entry = {
            timestamp: new Date().toISOString(),
            projectId,
            riskScore,
            violationCount: violations.length,
            decision,
            executionTimeMs,
        };
        this.entries.push(entry);
        return entry;
    }
    getEntries() {
        return this.entries;
    }
}
exports.RuntimeSecurityLogger = RuntimeSecurityLogger;
