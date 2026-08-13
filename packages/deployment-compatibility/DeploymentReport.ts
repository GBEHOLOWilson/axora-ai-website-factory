/**
 * DeploymentReport.ts
 *
 * Turns a decision + violation list into the structured readiness
 * report attached to every result — what a team (or a hackathon jury)
 * would look at as proof the compatibility check actually ran.
 */

import type { IDeploymentReportGenerator } from "./interfaces";
import type { DeploymentStatus, DeploymentViolation, ReadinessReport } from "./types";

export class DeploymentReport implements IDeploymentReportGenerator {
  generate(
    decision: DeploymentStatus,
    readinessScore: number,
    violations: DeploymentViolation[],
    recommendations: string[],
  ): ReadinessReport {
    return {
      title: "Deployment Readiness Report",
      generatedAt: new Date().toISOString(),
      decision,
      readinessScore,
      violations,
      recommendations,
    };
  }
}
