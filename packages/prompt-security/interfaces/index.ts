/**
 * interfaces/index.ts
 *
 * Contracts for every component of the Prompt Security module.
 * Depending on interfaces (not concrete classes) is what allows each
 * file to be swapped, mocked and tested in isolation.
 */

import {
  DetectedThreatDto,
  PolicyThresholdsDto,
  PromptRuleDefinition,
  PromptSecurityContextDto,
  PromptSecurityLogEntryDto,
  PromptSecurityReportDto,
  PromptSecurityResultDto,
  RiskLevel,
  SecurityPolicyLevel,
  SecurityStatus,
} from "../types/PromptSecurityTypes";

/** Source of truth for all detection rules. */
export interface IPromptRules {
  getRules(): PromptRuleDefinition[];
}

/** Scans a prompt against the rule set and returns every match found. */
export interface IPromptAnalyzer {
  analyze(prompt: string): DetectedThreatDto[];
}

/** Attempts to strip dangerous content while preserving legitimate intent. */
export interface IPromptCleaner {
  clean(
    prompt: string,
    threats: DetectedThreatDto[],
  ): { cleanPrompt: string; stillDangerous: boolean };
}

/** Resolves score thresholds for a given security policy level. */
export interface IPromptPolicy {
  getThresholds(policy: SecurityPolicyLevel): PolicyThresholdsDto;
}

/** Computes a 0-100 risk score and its corresponding risk level. */
export interface IPromptRiskScore {
  compute(threats: DetectedThreatDto[]): { score: number; level: RiskLevel };
}

/** Persists an audit trail of every Prompt Security decision. */
export interface IPromptLogger {
  log(entry: PromptSecurityLogEntryDto): void;
}

/** Builds the human-readable security report attached to every result. */
export interface IPromptReport {
  generate(
    threats: DetectedThreatDto[],
    riskScore: number,
    riskLevel: RiskLevel,
    decision: SecurityStatus,
  ): PromptSecurityReportDto;
}

/** Public contract of the orchestrating service. This is the only entry point. */
export interface IPromptSecurityService {
  evaluate(context: PromptSecurityContextDto): Promise<PromptSecurityResultDto>;
}
