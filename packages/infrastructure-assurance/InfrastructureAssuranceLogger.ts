import type { IInfraAssuranceLogger } from "./interfaces/index.js";

export class ConsoleInfrastructureAssuranceLogger implements IInfraAssuranceLogger {
  log(entry: {
    timestamp: string;
    projectId: string;
    riskScore: number;
    violationCount: number;
    decision: string;
    executionTimeMs: number;
  }): void {
    // eslint-disable-next-line no-console
    console.log(
      `[InfraAssurance] ${entry.timestamp} project=${entry.projectId} ` +
        `decision=${entry.decision} riskScore=${entry.riskScore} ` +
        `violations=${entry.violationCount} executionTimeMs=${entry.executionTimeMs}`
    );
  }
}
