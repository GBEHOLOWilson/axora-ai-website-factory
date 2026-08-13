/**
 * PromptSecurityTypes.ts
 *
 * Shared enums, DTOs and value objects for the Prompt Security module.
 * Single responsibility: type definitions only. No logic lives here.
 */

/** Final decision returned by the Prompt Security pipeline. */
export enum SecurityStatus {
  PASS = "PASS",
  CLEANED = "CLEANED",
  BLOCKED = "BLOCKED",
}

/** Human-readable risk bands derived from the numeric risk score. */
export enum RiskLevel {
  SAFE = "SAFE", // 0-20
  LOW = "LOW", // 21-40
  MEDIUM = "MEDIUM", // 41-60
  HIGH = "HIGH", // 61-80
  CRITICAL = "CRITICAL", // 81-100
}

/** Threat taxonomy detected by the PromptAnalyzer. */
export enum ThreatCategory {
  PROMPT_INJECTION = "PROMPT_INJECTION",
  JAILBREAK = "JAILBREAK",
  SYSTEM_PROMPT_LEAK = "SYSTEM_PROMPT_LEAK",
  DEVELOPER_PROMPT_EXTRACTION = "DEVELOPER_PROMPT_EXTRACTION",
  API_KEY_REQUEST = "API_KEY_REQUEST",
  TOKEN_EXTRACTION = "TOKEN_EXTRACTION",
  ROLE_MANIPULATION = "ROLE_MANIPULATION",
  SHELL_EXECUTION = "SHELL_EXECUTION",
  MALICIOUS_JAVASCRIPT = "MALICIOUS_JAVASCRIPT",
  DANGEROUS_SQL = "DANGEROUS_SQL",
  MALICIOUS_HTML = "MALICIOUS_HTML",
  OBFUSCATION = "OBFUSCATION",
}

/** Security policy level attached to a project (school site vs. bank site, etc.). */
export enum SecurityPolicyLevel {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
}

/** A single threat instance detected inside a prompt. */
export interface DetectedThreatDto {
  category: ThreatCategory;
  pattern: string;
  matchedText: string;
  severity: number; // 0-100 contribution to the risk score
  cleanable: boolean;
  description: string;
}

/** Everything the Prompt Security module needs to evaluate a request. */
export interface PromptSecurityContextDto {
  prompt: string;
  userId: string;
  projectId: string;
  projectType: string;
  conversationSummary?: string;
  securityPolicy: SecurityPolicyLevel;
  ipAddress?: string;
}

/** Thresholds resolved from a SecurityPolicyLevel. */
export interface PolicyThresholdsDto {
  cleanThreshold: number; // below this score: PASS
  blockThreshold: number; // at or above this score: BLOCKED (after cleaning attempt)
}

/** Structured, human-presentable report of a Prompt Security decision. */
export interface PromptSecurityReportDto {
  timestamp: string;
  riskScore: number;
  riskLevel: RiskLevel;
  detectedThreats: DetectedThreatDto[];
  decision: SecurityStatus;
  recommendations: string[];
}

/** Full result returned by PromptSecurityService.evaluate(). */
export interface PromptSecurityResultDto {
  status: SecurityStatus;
  riskScore: number;
  riskLevel: RiskLevel;
  detectedThreats: DetectedThreatDto[];
  cleanPrompt: string;
  recommendations: string[];
  executionTimeMs: number;
  securityReport: PromptSecurityReportDto;
}

/** Entry written by the PromptLogger for every evaluation. */
export interface PromptSecurityLogEntryDto {
  timestamp: string;
  userId: string;
  projectId: string;
  riskScore: number;
  detectedThreats: ThreatCategory[];
  decision: SecurityStatus;
  executionTimeMs: number;
}

/** Definition of a single detection rule (source of truth for PromptRules). */
export interface PromptRuleDefinition {
  id: string;
  category: ThreatCategory;
  pattern: RegExp;
  severity: number; // 0-100
  cleanable: boolean;
  description: string;
}
