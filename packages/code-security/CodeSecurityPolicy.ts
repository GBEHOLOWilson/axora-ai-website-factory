/**
 * CodeSecurityPolicy.ts
 *
 * Same purpose as Layer 2's OutputPolicy: resolves strictness from the
 * project's declared sensitivity rather than hardcoding thresholds in
 * every scanner.
 */

import type { ICodeSecurityPolicy } from "./interfaces";
import type { CodePolicyConfig, SecurityPolicyLevel } from "./types";

const POLICIES: Record<SecurityPolicyLevel, CodePolicyConfig> = {
  LOW: {
    level: "LOW",
    blockThreshold: 85,
    trustedCorsOrigin: "https://app.example.com",
  },
  MEDIUM: {
    level: "MEDIUM",
    blockThreshold: 70,
    trustedCorsOrigin: "https://app.example.com",
  },
  HIGH: {
    level: "HIGH",
    blockThreshold: 50,
    trustedCorsOrigin: "https://app.example.com",
  },
};

export class CodeSecurityPolicy implements ICodeSecurityPolicy {
  getPolicy(level: SecurityPolicyLevel): CodePolicyConfig {
    return POLICIES[level];
  }
}
