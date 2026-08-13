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
export declare class RuntimeSecurityLogger {
    private readonly entries;
    log(projectId: string, riskScore: number, violations: RuntimeViolation[], decision: RuntimeSecurityStatus, executionTimeMs: number): RuntimeSecurityLogEntry;
    getEntries(): ReadonlyArray<RuntimeSecurityLogEntry>;
}
