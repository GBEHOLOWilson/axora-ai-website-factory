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
export declare class PromptRiskScore implements IPromptRiskScore {
    compute(threats: DetectedThreatDto[]): {
        score: number;
        level: RiskLevel;
    };
    private static levelFor;
}
