import type { DnsRecord, InfraViolation } from "./types/index.js";

/**
 * DomainSecurityScanner — single responsibility: apply the Wayhost guide's domain/DNS
 * checklist (sections 4-6): DNSSEC, transfer lock, and — only if the project actually
 * uses professional email (e.g. a generated site's contact form sends mail) — SPF/DKIM/
 * DMARC records. Email-auth records are not flagged for projects with no email service,
 * since the guide only requires them "après configuration" of that service.
 */
export class DomainSecurityScanner {
  scan(input: {
    records: DnsRecord[];
    dnssecEnabled: boolean;
    transferLockEnabled: boolean;
    hasEmailService: boolean;
  }): InfraViolation[] {
    const violations: InfraViolation[] = [];

    if (!input.dnssecEnabled) {
      violations.push({
        category: "DNS_MISSING_DNSSEC",
        severity: "LOW",
        detail: "DNSSEC is not enabled on the domain. The guide lists it among the parameters to review regularly, where available.",
        autoFixable: false,
      });
    }

    if (!input.transferLockEnabled) {
      violations.push({
        category: "DNS_TRANSFER_LOCK_DISABLED",
        severity: "MEDIUM",
        detail: "Domain transfer lock is disabled — the guide recommends enabling it to prevent unauthorized transfers.",
        autoFixable: false,
      });
    }

    if (input.hasEmailService) {
      const types = new Set(input.records.map((r) => r.type));
      const hasSpfOrDkimOrDmarc = input.records.some(
        (r) => r.type === "TXT" && /spf|dkim|dmarc/i.test(r.value)
      );
      if (!types.has("MX") || !hasSpfOrDkimOrDmarc) {
        violations.push({
          category: "DNS_MISSING_EMAIL_AUTH_RECORDS",
          severity: "HIGH",
          detail:
            "Email service is enabled for this project but MX and/or SPF/DKIM/DMARC records " +
            "were not found — the guide requires these before relying on outgoing mail (e.g. " +
            "a generated site's contact form) reaching inboxes instead of spam.",
          autoFixable: false,
        });
      }
    }

    return violations;
  }
}
