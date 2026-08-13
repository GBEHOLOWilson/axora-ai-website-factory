/**
 * CodeSecurityPolicy.ts
 *
 * Same purpose as Layer 2's OutputPolicy: resolves strictness from the
 * project's declared sensitivity rather than hardcoding thresholds in
 * every scanner.
 */
import type { ICodeSecurityPolicy } from "./interfaces";
import type { CodePolicyConfig, SecurityPolicyLevel } from "./types";
export declare class CodeSecurityPolicy implements ICodeSecurityPolicy {
    getPolicy(level: SecurityPolicyLevel): CodePolicyConfig;
}
