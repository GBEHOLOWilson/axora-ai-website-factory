/**
 * CodeSecurityReport.ts
 *
 * Turns a decision + violation list into the structured report attached
 * to every CodeSecurityResult — the artifact a team would show as proof
 * this pipeline actually runs (same "keep a simple proof" principle
 * from the DevSecOps guide this platform follows).
 */

import type { ICodeSecurityReportGenerator } from "./interfaces";
import type { CodeStatus, CodeViolation, SecurityReport } from "./types";

export class CodeSecurityReport implements ICodeSecurityReportGenerator {
  generate(
    decision: CodeStatus,
    riskScore: number,
    violations: CodeViolation[],
    recommendations: string[],
  ): SecurityReport {
    return {
      title: "Code Security Report",
      generatedAt: new Date().toISOString(),
      decision,
      riskScore,
      violations,
      recommendations,
    };
  }
}
