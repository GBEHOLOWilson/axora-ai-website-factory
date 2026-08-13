import type { SshKeyEntry, InfraViolation } from "./types/index.js";

/**
 * SshKeyHygieneScanner — single responsibility: apply the Wayhost guide's SSH key
 * checklist (section 2, "Gérer les clés SSH"): explicit naming, no private key material
 * ever uploaded, and stale/departed-owner keys removed.
 */
export class SshKeyHygieneScanner {
  private static readonly STALE_THRESHOLD_DAYS = 180;

  scan(keys: SshKeyEntry[]): InfraViolation[] {
    const violations: InfraViolation[] = [];

    for (const key of keys) {
      if (key.isPrivateKeyMaterial) {
        violations.push({
          category: "SSH_PRIVATE_KEY_UPLOADED",
          severity: "CRITICAL",
          detail: `Key "${key.name}" appears to be private key material, not a public key. The guide is explicit: never upload a private key — it must stay on its owner's machine.`,
          autoFixable: false,
        });
        continue;
      }

      if (!key.ownerStillActive) {
        violations.push({
          category: "SSH_KEY_UNNAMED_OR_STALE",
          severity: "HIGH",
          detail: `Key "${key.name}" belongs to a collaborator who is no longer active — the guide recommends removing such keys immediately.`,
          autoFixable: false,
        });
        continue;
      }

      if (key.lastUsedDaysAgo > SshKeyHygieneScanner.STALE_THRESHOLD_DAYS) {
        violations.push({
          category: "SSH_KEY_UNNAMED_OR_STALE",
          severity: "MEDIUM",
          detail: `Key "${key.name}" has not been used in ${key.lastUsedDaysAgo} days — review whether it is still needed.`,
          autoFixable: false,
        });
      }
    }

    return violations;
  }
}
