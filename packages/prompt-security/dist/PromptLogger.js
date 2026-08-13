"use strict";
/**
 * PromptLogger.ts
 *
 * Single responsibility: persist an audit trail of every evaluation.
 * This default implementation logs to stdout as structured JSON
 * (container-friendly, ready to be shipped by any log collector).
 * Swap it for a database/queue-backed implementation in production —
 * callers only depend on IPromptLogger, so nothing else changes.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromptLogger = void 0;
class PromptLogger {
    log(entry) {
        // eslint-disable-next-line no-console
        console.log(JSON.stringify({ module: "PromptSecurity", ...entry }));
    }
}
exports.PromptLogger = PromptLogger;
