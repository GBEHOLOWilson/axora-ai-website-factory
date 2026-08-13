"use strict";
/**
 * PromptPolicy.ts
 *
 * Single responsibility: translate a SecurityPolicyLevel (LOW/MEDIUM/HIGH)
 * into concrete numeric thresholds. A "school website" project can run
 * on a permissive LOW policy; a "banking" project should run HIGH.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromptPolicy = void 0;
const PromptSecurityTypes_1 = require("./types/PromptSecurityTypes");
const THRESHOLDS = {
    [PromptSecurityTypes_1.SecurityPolicyLevel.LOW]: { cleanThreshold: 50, blockThreshold: 85 },
    [PromptSecurityTypes_1.SecurityPolicyLevel.MEDIUM]: { cleanThreshold: 35, blockThreshold: 70 },
    [PromptSecurityTypes_1.SecurityPolicyLevel.HIGH]: { cleanThreshold: 20, blockThreshold: 55 },
};
class PromptPolicy {
    getThresholds(policy) {
        return THRESHOLDS[policy] ?? THRESHOLDS[PromptSecurityTypes_1.SecurityPolicyLevel.MEDIUM];
    }
}
exports.PromptPolicy = PromptPolicy;
