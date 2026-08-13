import type { InfraViolation } from "./types/index.js";

/**
 * BackupReadinessScanner — single responsibility: enforce the Wayhost guide's rule that a
 * verified, restorable backup must exist before any destructive VPS operation (reinstall,
 * reset, deletion) — section 2, "Sauvegardes et actions critiques": "Ne lancez jamais cette
 * opération sans sauvegarde vérifiée et validation explicite."
 *
 * This only matters when `aboutToPerformDestructiveOp` is true — routine deploys of a
 * generated site are not destructive VPS operations and are out of scope here.
 */
export class BackupReadinessScanner {
  private static readonly STALE_BACKUP_THRESHOLD_DAYS = 7;

  scan(input: {
    aboutToPerformDestructiveOp: boolean;
    lastBackup: { timestamp: string; verifiedRestorable: boolean } | null;
  }): InfraViolation[] {
    if (!input.aboutToPerformDestructiveOp) {
      return [];
    }

    if (!input.lastBackup) {
      return [
        {
          category: "BACKUP_MISSING_OR_STALE",
          severity: "CRITICAL",
          detail: "A destructive operation is about to run and no backup was found. The guide is explicit: never proceed without a verified backup.",
          autoFixable: false,
        },
      ];
    }

    if (!input.lastBackup.verifiedRestorable) {
      return [
        {
          category: "BACKUP_MISSING_OR_STALE",
          severity: "HIGH",
          detail: `A backup exists (${input.lastBackup.timestamp}) but has not been verified as restorable — the guide requires confirming a backup is exploitable, not just that it exists.`,
          autoFixable: false,
        },
      ];
    }

    const ageDays = this.daysSince(input.lastBackup.timestamp);
    if (ageDays > BackupReadinessScanner.STALE_BACKUP_THRESHOLD_DAYS) {
      return [
        {
          category: "BACKUP_MISSING_OR_STALE",
          severity: "MEDIUM",
          detail: `Last verified backup is ${ageDays} day(s) old — consider refreshing it before proceeding.`,
          autoFixable: false,
        },
      ];
    }

    return [];
  }

  private daysSince(isoTimestamp: string): number {
    const then = new Date(isoTimestamp).getTime();
    const now = Date.now();
    return Math.max(0, Math.floor((now - then) / (1000 * 60 * 60 * 24)));
  }
}
