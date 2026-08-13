/**
 * OutputLogger.ts
 *
 * Every decision this module makes is logged as a single structured
 * entry — timestamp, project, retry count, risk score, violation count,
 * decision, duration. This is the audit trail a team would show a
 * security reviewer (or a hackathon jury) as proof the pipeline actually
 * runs, not just that it exists on paper.
 *
 * The console implementation is a sane default; any real deployment can
 * inject a different `IOutputLogger` (file, ELK, Datadog, ...) without
 * changing AIOutputValidationService.
 */
import type { IOutputLogger } from "./interfaces";
import type { OutputLogEntry } from "./types";
export declare class OutputLogger implements IOutputLogger {
    log(entry: OutputLogEntry): void;
}
