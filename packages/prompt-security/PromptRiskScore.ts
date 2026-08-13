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

import { IPromptRiskScore } from "./interfaces";
import { DetectedThreatDto, RiskLevel } from "./types/PromptSecurityTypes";

const ADDITIONAL_THREAT_WEIGHT = 0.15;

export class PromptRiskScore implements IPromptRiskScore {
  public compute(threats: DetectedThreatDto[]): { score: number; level: RiskLevel } {
    if (threats.length === 0) {
      return { score: 0, level: RiskLevel.SAFE };
    }

    const sortedBySeverity = [...threats].sort((a, b) => b.severity - a.severity);
    const [worst, ...rest] = sortedBySeverity;

    const additionalContribution = rest.reduce(
      (sum, t) => sum + t.severity * ADDITIONAL_THREAT_WEIGHT,
      0,
    );

    const rawScore = worst.severity + additionalContribution;
    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    return { score, level: PromptRiskScore.levelFor(score) };
  }

  private static levelFor(score: number): RiskLevel {
    if (score <= 20) return RiskLevel.SAFE;
    if (score <= 40) return RiskLevel.LOW;
    if (score <= 60) return RiskLevel.MEDIUM;
    if (score <= 80) return RiskLevel.HIGH;
    return RiskLevel.CRITICAL;
  }
}
