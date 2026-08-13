import type { Severity } from "./types/index.js";
import type { IInfraAssurancePolicy } from "./interfaces/index.js";

/**
 * InfrastructureAssurancePolicy — single responsibility: decide which severities must
 * BLOCK regardless of auto-fixability. Same rule used across every layer of the Security
 * Engine: CRITICAL always blocks (a fix here still needs a human to confirm, e.g. rotate
 * a leaked key or re-point a DNS record); HIGH blocks unless auto-fixable; MEDIUM/LOW never
 * block on their own — they are recorded and surfaced as recommendations instead.
 */
export class DefaultInfrastructureAssurancePolicy implements IInfraAssurancePolicy {
  mustBlock(severity: Severity, autoFixable: boolean): boolean {
    if (severity === "CRITICAL") {
      return true;
    }
    if (severity === "HIGH") {
      return !autoFixable;
    }
    return false;
  }
}
