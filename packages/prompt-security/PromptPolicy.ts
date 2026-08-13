/**
 * PromptPolicy.ts
 *
 * Single responsibility: translate a SecurityPolicyLevel (LOW/MEDIUM/HIGH)
 * into concrete numeric thresholds. A "school website" project can run
 * on a permissive LOW policy; a "banking" project should run HIGH.
 */

import { IPromptPolicy } from "./interfaces";
import { PolicyThresholdsDto, SecurityPolicyLevel } from "./types/PromptSecurityTypes";

const THRESHOLDS: Record<SecurityPolicyLevel, PolicyThresholdsDto> = {
  [SecurityPolicyLevel.LOW]: { cleanThreshold: 50, blockThreshold: 85 },
  [SecurityPolicyLevel.MEDIUM]: { cleanThreshold: 35, blockThreshold: 70 },
  [SecurityPolicyLevel.HIGH]: { cleanThreshold: 20, blockThreshold: 55 },
};

export class PromptPolicy implements IPromptPolicy {
  public getThresholds(policy: SecurityPolicyLevel): PolicyThresholdsDto {
    return THRESHOLDS[policy] ?? THRESHOLDS[SecurityPolicyLevel.MEDIUM];
  }
}
