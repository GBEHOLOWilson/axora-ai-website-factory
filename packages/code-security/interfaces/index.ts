/**
 * interfaces/index.ts
 *
 * Every scanner depends on its interface, never a concrete class
 * (Dependency Inversion) — constructor injection throughout, matching
 * Layers 1 and 2.
 */

import type {
  CodePolicyConfig,
  CodeSecurityInput,
  CodeSecurityLogEntry,
  CodeSecurityResult,
  CodeViolation,
  GeneratedProject,
  SecurityPolicyLevel,
  SecurityReport,
  StepResult,
} from "../types";

export interface IXSSScanner {
  scan(project: GeneratedProject): StepResult;
}

export interface IInjectionScanner {
  scan(project: GeneratedProject): StepResult;
}

export interface ICryptoWeaknessScanner {
  scan(project: GeneratedProject): StepResult;
}

export interface ICodeSecretScanner {
  scan(project: GeneratedProject): StepResult;
}

export interface IConfigSecurityScanner {
  scan(project: GeneratedProject): StepResult;
}

export interface IPrototypePollutionScanner {
  scan(project: GeneratedProject): StepResult;
}

export interface ICodeSecurityPolicy {
  getPolicy(level: SecurityPolicyLevel): CodePolicyConfig;
}

export interface ICodeSecurityLogger {
  log(entry: CodeSecurityLogEntry): void;
}

export interface ICodeSecurityReportGenerator {
  generate(
    decision: CodeSecurityResult["status"],
    riskScore: number,
    violations: CodeViolation[],
    recommendations: string[],
  ): SecurityReport;
}

export interface ICodeSecurityService {
  scan(input: CodeSecurityInput): Promise<CodeSecurityResult>;
}
