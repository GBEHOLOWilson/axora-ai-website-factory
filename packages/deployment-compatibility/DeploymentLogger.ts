/**
 * DeploymentLogger.ts
 *
 * One structured entry per readiness check — same audit-trail principle
 * as every earlier layer's logger. Injectable so a real deployment can
 * swap the console sink without touching the orchestrator.
 */

import type { IDeploymentLogger } from "./interfaces";
import type { DeploymentLogEntry } from "./types";

export class DeploymentLogger implements IDeploymentLogger {
  log(entry: DeploymentLogEntry): void {
    // eslint-disable-next-line no-console
    console.log(
      `[deployment-compatibility] ${entry.timestamp} project=${entry.projectId} ` +
        `readiness=${entry.readinessScore} violations=${entry.violationCount} ` +
        `decision=${entry.decision} duration=${entry.executionTime}`,
    );
  }
}
