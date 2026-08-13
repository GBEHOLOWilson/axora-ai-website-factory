import type { InfraAssuranceReportData, Severity } from "../types/index.js";

export interface IInfraAssuranceLogger {
  log(entry: {
    timestamp: string;
    projectId: string;
    riskScore: number;
    violationCount: number;
    decision: string;
    executionTimeMs: number;
  }): void;
}

export interface IInfraAssuranceReportRenderer {
  render(data: InfraAssuranceReportData): string;
}

export interface IInfraAssurancePolicy {
  /** True if a finding of this severity must BLOCK even when technically auto-fixable. */
  mustBlock(severity: Severity, autoFixable: boolean): boolean;
}
