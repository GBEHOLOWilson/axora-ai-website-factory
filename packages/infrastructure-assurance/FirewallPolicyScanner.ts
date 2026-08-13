import type { FirewallRule, InfraViolation } from "./types/index.js";

/**
 * FirewallPolicyScanner — single responsibility: check the VPS firewall configuration
 * against the "refus par défaut pour les connexions entrantes" principle from ITNET's
 * own Wayhost panel documentation (section 3, "Groupes de sécurité et pare-feu").
 *
 * This scanner only ever reads and reports — it never rewrites firewall rules itself.
 * Unlike a missing CI/CD file (safe to scaffold), mutating live network rules from an
 * automated scanner without human review is exactly the kind of action that could lock
 * an admin out of their own server; the Wayhost guide itself recommends keeping a console
 * access path open before touching SSH-related rules for that reason.
 */
export class FirewallPolicyScanner {
  scan(rules: FirewallRule[]): InfraViolation[] {
    const violations: InfraViolation[] = [];

    const inboundAllowAll = rules.find(
      (r) => r.direction === "INBOUND" && r.action === "ALLOW" && r.source === "0.0.0.0/0" && r.port === "*"
    );
    if (inboundAllowAll) {
      violations.push({
        category: "FIREWALL_DEFAULT_ALLOW_INBOUND",
        severity: "CRITICAL",
        detail: `Rule "${inboundAllowAll.label}" allows all inbound traffic from 0.0.0.0/0 on all ports — the Wayhost guide recommends default-deny inbound with only necessary ports opened.`,
        autoFixable: false,
      });
    }

    const sshOpenToInternet = rules.find(
      (r) =>
        r.direction === "INBOUND" &&
        r.action === "ALLOW" &&
        r.source === "0.0.0.0/0" &&
        (r.port === "22" || r.port.includes("22"))
    );
    if (sshOpenToInternet) {
      violations.push({
        category: "FIREWALL_SSH_OPEN_TO_INTERNET",
        severity: "CRITICAL",
        detail: `Rule "${sshOpenToInternet.label}" exposes SSH (port 22) to 0.0.0.0/0. The guide explicitly lists this source as appropriate for public HTTP/HTTPS only, not for SSH — restrict to a fixed admin IP or VPN.`,
        autoFixable: false,
      });
    }

    const dbPortsPublic = rules.filter(
      (r) =>
        r.direction === "INBOUND" &&
        r.action === "ALLOW" &&
        r.source === "0.0.0.0/0" &&
        /5432|3306|27017|6379/.test(r.port)
    );
    for (const rule of dbPortsPublic) {
      violations.push({
        category: "FIREWALL_DB_PORT_PUBLIC",
        severity: "HIGH",
        detail: `Rule "${rule.label}" exposes a database port (${rule.port}) directly to the internet — the guide recommends a private network or application-only source for database access.`,
        autoFixable: false,
      });
    }

    return violations;
  }
}
