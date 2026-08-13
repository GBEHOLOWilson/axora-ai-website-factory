"use strict";
/**
 * CodeSecurityPolicy.ts
 *
 * Same purpose as Layer 2's OutputPolicy: resolves strictness from the
 * project's declared sensitivity rather than hardcoding thresholds in
 * every scanner.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeSecurityPolicy = void 0;
const POLICIES = {
    LOW: {
        level: "LOW",
        blockThreshold: 85,
        trustedCorsOrigin: "https://app.example.com",
    },
    MEDIUM: {
        level: "MEDIUM",
        blockThreshold: 70,
        trustedCorsOrigin: "https://app.example.com",
    },
    HIGH: {
        level: "HIGH",
        blockThreshold: 50,
        trustedCorsOrigin: "https://app.example.com",
    },
};
class CodeSecurityPolicy {
    getPolicy(level) {
        return POLICIES[level];
    }
}
exports.CodeSecurityPolicy = CodeSecurityPolicy;
