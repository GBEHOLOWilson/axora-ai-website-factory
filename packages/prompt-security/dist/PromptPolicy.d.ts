/**
 * PromptPolicy.ts
 *
 * Single responsibility: translate a SecurityPolicyLevel (LOW/MEDIUM/HIGH)
 * into concrete numeric thresholds. A "school website" project can run
 * on a permissive LOW policy; a "banking" project should run HIGH.
 */
import { IPromptPolicy } from "./interfaces";
import { PolicyThresholdsDto, SecurityPolicyLevel } from "./types/PromptSecurityTypes";
export declare class PromptPolicy implements IPromptPolicy {
    getThresholds(policy: SecurityPolicyLevel): PolicyThresholdsDto;
}
