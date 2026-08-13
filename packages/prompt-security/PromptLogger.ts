/**
 * PromptLogger.ts
 *
 * Single responsibility: persist an audit trail of every evaluation.
 * This default implementation logs to stdout as structured JSON
 * (container-friendly, ready to be shipped by any log collector).
 * Swap it for a database/queue-backed implementation in production —
 * callers only depend on IPromptLogger, so nothing else changes.
 */

import { IPromptLogger } from "./interfaces";
import { PromptSecurityLogEntryDto } from "./types/PromptSecurityTypes";

export class PromptLogger implements IPromptLogger {
  public log(entry: PromptSecurityLogEntryDto): void {
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ module: "PromptSecurity", ...entry }));
  }
}
