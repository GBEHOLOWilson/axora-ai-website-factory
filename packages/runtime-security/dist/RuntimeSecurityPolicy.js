"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuntimeSecurityPolicy = void 0;
/**
 * RuntimeSecurityPolicy.ts
 *
 * Same role as the policy classes in Layers 1-6: centralizes every
 * threshold so a policy change never requires touching a scanner.
 *
 * Runtime Security never treats a single finding as an automatic,
 * unconditional block the way Build Security does for CRITICAL
 * findings — every finding in this module is either LOW (informational,
 * e.g. rate limiting) or auto-fixable (headers, error leakage, payload
 * limit, process handlers). A BLOCKED result here should only ever
 * happen if, after cleanup, something the policy considers
 * non-fixable remains — which today means: nothing does, by design.
 * The hook exists so a future scanner with a genuinely non-fixable
 * finding (e.g. a hardcoded runtime secret) can plug into the same
 * decision path without changing the orchestrator.
 */
class RuntimeSecurityPolicy {
    isNonFixable(violation) {
        return !violation.autoFixed;
    }
    /**
     * Only LOW-severity, non-fixable findings (currently: missing rate
     * limiting) are allowed to remain without blocking — anything more
     * severe that somehow isn't auto-fixable should block for human
     * review rather than pass silently.
     */
    blocksDespiteBeingUnfixed(violation) {
        if (violation.autoFixed) {
            return false;
        }
        return violation.severity !== "LOW";
    }
    riskScoreBlockThreshold(sensitivity) {
        switch (sensitivity) {
            case "HIGH":
                return 70;
            case "MEDIUM":
                return 85;
            case "LOW":
                return 95;
        }
    }
    severityWeight(severity) {
        switch (severity) {
            case "CRITICAL":
                return 90;
            case "HIGH":
                return 65;
            case "MEDIUM":
                return 35;
            case "LOW":
                return 10;
        }
    }
}
exports.RuntimeSecurityPolicy = RuntimeSecurityPolicy;
