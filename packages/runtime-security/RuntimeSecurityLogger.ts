import { RuntimeSecurityStatus, RuntimeViolation } from "./types";

export interface RuntimeSecurityLogEntry {
  timestamp: string;
  projectId: string;
  riskScore: number;
  violationCount: number;
  decision: RuntimeSecurityStatus;
  executionTimeMs: number;
}

/**
 * RuntimeSecurityLogger.ts
 *
 * Emits one structured entry per run, same shape and intent as the
 * loggers in Layers 1-6.
 */
export class RuntimeSecurityLogger {
  private readonly entries: RuntimeSecurityLogEntry[] = [];

  public log(
    projectId: string,
    riskScore: number,
    violations: RuntimeViolation[],
    decision: RuntimeSecurityStatus,
    executionTimeMs: number
  ): RuntimeSecurityLogEntry {
    const entry: RuntimeSecurityLogEntry = {
      timestamp: new Date().toISOString(),
      projectId,
      riskScore,
      violationCount: violations.length,
      decision,
      executionTimeMs,
    };

    this.entries.push(entry);
    return entry;
  }

  public getEntries(): ReadonlyArray<RuntimeSecurityLogEntry> {
    return this.entries;
  }
}
