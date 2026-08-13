"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuntimeRiskScore = void 0;
/**
 * RuntimeRiskScore.ts
 *
 * Same scoring philosophy as every earlier risk-scoring layer: the
 * single highest-severity finding dominates the score, and each
 * additional finding contributes a smaller weighted amount.
 */
class RuntimeRiskScore {
    policy;
    static ADDITIONAL_FINDING_WEIGHT = 0.15;
    constructor(policy) {
        this.policy = policy;
    }
    compute(violations) {
        if (violations.length === 0) {
            return 0;
        }
        const weights = violations
            .map((violation) => this.policy.severityWeight(violation.severity))
            .sort((a, b) => b - a);
        const [dominant, ...rest] = weights;
        const additionalContribution = rest.reduce((sum, weight) => sum + weight * RuntimeRiskScore.ADDITIONAL_FINDING_WEIGHT, 0);
        return Math.min(100, Math.round(dominant + additionalContribution));
    }
}
exports.RuntimeRiskScore = RuntimeRiskScore;
