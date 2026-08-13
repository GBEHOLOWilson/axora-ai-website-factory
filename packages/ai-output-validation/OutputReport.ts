/**
 * OutputReport.ts
 *
 * Turns a decision + violation list into the structured report attached
 * to every ValidationResult. This is what gets shown to a developer (or
 * printed as CI pipeline evidence) — the same "keep a simple proof"
 * principle from the DevSecOps guide this platform follows.
 */

import type { IOutputReportGenerator } from "./interfaces";
import type { OutputStatus, SecurityReport, Violation } from "./types";

export class OutputReport implements IOutputReportGenerator {
  generate(
    decision: OutputStatus,
    riskScore: number,
    violations: Violation[],
    recommendations: string[],
  ): SecurityReport {
    return {
      title: "AI Output Validation Report",
      generatedAt: new Date().toISOString(),
      decision,
      riskScore,
      violations,
      recommendations,
    };
  }
}
