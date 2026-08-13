/**
 * DeploymentLogger.ts
 *
 * One structured entry per readiness check — same audit-trail principle
 * as every earlier layer's logger. Injectable so a real deployment can
 * swap the console sink without touching the orchestrator.
 */
import type { IDeploymentLogger } from "./interfaces";
import type { DeploymentLogEntry } from "./types";
export declare class DeploymentLogger implements IDeploymentLogger {
    log(entry: DeploymentLogEntry): void;
}
