/**
 * CodeSecurityLogger.ts
 *
 * One structured entry per scan — same audit-trail principle as
 * Layer 2's OutputLogger. Injectable so a real deployment can swap the
 * console sink for a file/ELK/Datadog target without touching the
 * orchestrator.
 */
import type { ICodeSecurityLogger } from "./interfaces";
import type { CodeSecurityLogEntry } from "./types";
export declare class CodeSecurityLogger implements ICodeSecurityLogger {
    log(entry: CodeSecurityLogEntry): void;
}
