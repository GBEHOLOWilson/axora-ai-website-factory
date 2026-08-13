import { RuntimeViolation } from "./types";
import { RuntimeSecurityPolicy } from "./RuntimeSecurityPolicy";
/**
 * RuntimeRiskScore.ts
 *
 * Same scoring philosophy as every earlier risk-scoring layer: the
 * single highest-severity finding dominates the score, and each
 * additional finding contributes a smaller weighted amount.
 */
export declare class RuntimeRiskScore {
    private readonly policy;
    private static readonly ADDITIONAL_FINDING_WEIGHT;
    constructor(policy: RuntimeSecurityPolicy);
    compute(violations: RuntimeViolation[]): number;
}
