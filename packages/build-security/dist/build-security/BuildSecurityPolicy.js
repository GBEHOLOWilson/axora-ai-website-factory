"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildSecurityPolicy = void 0;
/**
 * Decides PASS / CLEANED / BLOCKED from a violation list and a policy level.
 *
 * CLEANED never actually happens in this layer today (no scanner here currently auto-fixes —
 * unlike Layer 3's ConfigSecurityScanner, there is no safe automatic rewrite for a CVE'd
 * dependency, a malicious lifecycle script, an exposed client secret, a dangerous build script,
 * or a stale lockfile without running real package-manager commands). The policy still exposes
 * CLEANED as a first-class outcome so a future auto-fixing scanner (e.g. one that bumps a pinned
 * dependency version) can be added without changing this contract.
 */
class BuildSecurityPolicy {
    getBlockingSeverities(level) {
        switch (level) {
            case 'HIGH':
                return new Set(['MEDIUM', 'HIGH', 'CRITICAL']);
            case 'MEDIUM':
                return new Set(['HIGH', 'CRITICAL']);
            case 'LOW':
            default:
                return new Set(['CRITICAL']);
        }
    }
    computeStatus(violations, level) {
        if (violations.length === 0)
            return 'PASS';
        const blocking = this.getBlockingSeverities(level);
        const hasBlockingViolation = violations.some((v) => blocking.has(v.severity));
        if (hasBlockingViolation)
            return 'BLOCKED';
        const hasAutoFixed = violations.some((v) => v.autoFixed);
        if (hasAutoFixed)
            return 'CLEANED';
        // Violations exist but none crossed the policy's blocking threshold and none were
        // auto-fixed (e.g. a LOW-severity advisory under a LOW policy level) — surfaced via
        // recommendations, but does not stop the pipeline.
        return 'PASS';
    }
}
exports.BuildSecurityPolicy = BuildSecurityPolicy;
