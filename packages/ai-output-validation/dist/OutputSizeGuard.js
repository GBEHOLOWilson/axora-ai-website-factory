"use strict";
/**
 * OutputSizeGuard.ts
 *
 * Guards against disproportionate generation: an LLM entering a
 * degenerate loop (or a malicious prompt that slipped through Layer 1)
 * could produce an enormous payload, driving up API cost and risking an
 * application-level denial of service downstream. This is a fast,
 * cheap check that runs before the more expensive content scans.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutputSizeGuard = void 0;
class OutputSizeGuard {
    policy;
    constructor(policy) {
        this.policy = policy;
    }
    check(output) {
        const sizeBytes = Buffer.byteLength(JSON.stringify(output), "utf8");
        const violations = [];
        if (sizeBytes > this.policy.maxOutputSizeBytes) {
            violations.push({
                category: "OVERSIZED_OUTPUT",
                severity: "HIGH",
                detail: `Generated output is ${sizeBytes} bytes, exceeding the ${this.policy.maxOutputSizeBytes} byte limit for policy level "${this.policy.level}".`,
                location: "output",
                // Truncating generated code would produce broken files, so this
                // is never auto-cleaned — it forces a BLOCKED decision instead.
                cleanable: false,
            });
        }
        return { violations, output };
    }
}
exports.OutputSizeGuard = OutputSizeGuard;
