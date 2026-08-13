"use strict";
/**
 * PromptRiskScore.ts
 *
 * Single responsibility: turn a list of detected threats into a single
 * 0-100 risk score and its corresponding RiskLevel band.
 *
 * Algorithm (documented so it is auditable, not a black box):
 *  1. Start from the single highest-severity threat (the worst offender
 *     dominates the score — one CRITICAL threat should not be diluted
 *     by five harmless ones).
 *  2. Add a smaller weighted contribution for every additional threat,
 *     to reflect that multiple simultaneous signals raise suspicion.
 *  3. Clamp to [0, 100].
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromptRiskScore = void 0;
const PromptSecurityTypes_1 = require("./types/PromptSecurityTypes");
const ADDITIONAL_THREAT_WEIGHT = 0.15;
class PromptRiskScore {
    compute(threats) {
        if (threats.length === 0) {
            return { score: 0, level: PromptSecurityTypes_1.RiskLevel.SAFE };
        }
        const sortedBySeverity = [...threats].sort((a, b) => b.severity - a.severity);
        const [worst, ...rest] = sortedBySeverity;
        const additionalContribution = rest.reduce((sum, t) => sum + t.severity * ADDITIONAL_THREAT_WEIGHT, 0);
        const rawScore = worst.severity + additionalContribution;
        const score = Math.max(0, Math.min(100, Math.round(rawScore)));
        return { score, level: PromptRiskScore.levelFor(score) };
    }
    static levelFor(score) {
        if (score <= 20)
            return PromptSecurityTypes_1.RiskLevel.SAFE;
        if (score <= 40)
            return PromptSecurityTypes_1.RiskLevel.LOW;
        if (score <= 60)
            return PromptSecurityTypes_1.RiskLevel.MEDIUM;
        if (score <= 80)
            return PromptSecurityTypes_1.RiskLevel.HIGH;
        return PromptSecurityTypes_1.RiskLevel.CRITICAL;
    }
}
exports.PromptRiskScore = PromptRiskScore;
