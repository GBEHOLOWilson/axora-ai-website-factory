import { RuntimeViolation } from "./types";
import { RuntimeSecurityPolicy } from "./RuntimeSecurityPolicy";

/**
 * RuntimeRiskScore.ts
 *
 * Same scoring philosophy as every earlier risk-scoring layer: the
 * single highest-severity finding dominates the score, and each
 * additional finding contributes a smaller weighted amount.
 */
export class RuntimeRiskScore {
  private static readonly ADDITIONAL_FINDING_WEIGHT = 0.15;

  constructor(private readonly policy: RuntimeSecurityPolicy) {}

  public compute(violations: RuntimeViolation[]): number {
    if (violations.length === 0) {
      return 0;
    }

    const weights = violations
      .map((violation) => this.policy.severityWeight(violation.severity))
      .sort((a, b) => b - a);

    const [dominant, ...rest] = weights;
    const additionalContribution = rest.reduce(
      (sum, weight) => sum + weight * RuntimeRiskScore.ADDITIONAL_FINDING_WEIGHT,
      0
    );

    return Math.min(100, Math.round(dominant + additionalContribution));
  }
}
