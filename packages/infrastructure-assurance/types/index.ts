/**
 * Shared types for the Infrastructure & DAST Assurance layer (Layer 9).
 *
 * This layer closes three gaps left open by Layers 1-8:
 *   1. Layers 1-8 secure the *generated site's code and build*, but nothing verifies the
 *      site once it is actually live — that's DAST (DastProbe below).
 *   2. The team's Fiche J1 promises a GitLab CI/CD pipeline running SAST/SCA/SonarQube/DAST
 *      on every Merge Request. Layers 1-8 are an in-app TypeScript library, not that
 *      pipeline — CiCdPipelineVerifier checks the promised automation actually exists as
 *      a repo artifact, and can scaffold it when it doesn't.
 *   3. Layers 1-8 secure the *application*. None of them secure the *Wayhost VPS itself*
 *      (firewall, SSH keys, DNS/email records, backups) — the four infra scanners below
 *      implement the hardening checklist from ITNET's own Wayhost panel documentation.
 *
 * Same Common Security Contract as Layers 1-8: status / riskScore / violations /
 * recommendations / executionTime / securityReport, so this layer plugs into the same
 * Security Assessment Report (Layer 8) aggregator as any other layer.
 */

export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type InfraAssuranceStatus = "PASS" | "CLEANED" | "BLOCKED";

export type InfraViolationCategory =
  | "DAST_SENSITIVE_PATH_EXPOSED"
  | "DAST_MISSING_HTTPS_REDIRECT"
  | "DAST_HEADER_NOT_ACTUALLY_SERVED"
  | "DAST_VERBOSE_ERROR_LEAK"
  | "CICD_PIPELINE_MISSING"
  | "CICD_STAGE_MISSING"
  | "FIREWALL_DEFAULT_ALLOW_INBOUND"
  | "FIREWALL_SSH_OPEN_TO_INTERNET"
  | "FIREWALL_DB_PORT_PUBLIC"
  | "SSH_KEY_UNNAMED_OR_STALE"
  | "SSH_PRIVATE_KEY_UPLOADED"
  | "DNS_MISSING_DNSSEC"
  | "DNS_TRANSFER_LOCK_DISABLED"
  | "DNS_MISSING_EMAIL_AUTH_RECORDS"
  | "BACKUP_MISSING_OR_STALE";

export interface InfraViolation {
  readonly category: InfraViolationCategory;
  readonly severity: Severity;
  readonly detail: string;
  readonly autoFixable: boolean;
  fixed?: boolean;
}

export interface ProjectFile {
  readonly path: string;
  readonly content: string;
}

/** Minimal HTTP response shape needed by DastProbe — decoupled from any specific fetch implementation. */
export interface ProbeResponse {
  readonly status: number;
  readonly headers: Record<string, string>;
  readonly bodySample: string;
  readonly finalUrl: string;
}

/** Injectable so tests never make a real network call, and a real fetch/OWASP ZAP client can be swapped in later. */
export interface IHttpProbeClient {
  get(url: string): Promise<ProbeResponse>;
}

export interface FirewallRule {
  readonly direction: "INBOUND" | "OUTBOUND";
  readonly protocol: "TCP" | "UDP" | "ICMP";
  readonly port: string;
  readonly source: string; // CIDR, e.g. "0.0.0.0/0" or "203.0.113.4/32"
  readonly action: "ALLOW" | "DENY";
  readonly label: string;
}

export interface SshKeyEntry {
  readonly name: string;
  readonly isPrivateKeyMaterial: boolean;
  readonly ownerStillActive: boolean;
  readonly lastUsedDaysAgo: number;
}

export interface DnsRecord {
  readonly type: "A" | "AAAA" | "CNAME" | "MX" | "TXT" | "NS";
  readonly name: string;
  readonly value: string;
}

export interface WayhostInfrastructureConfig {
  readonly firewallRules: FirewallRule[];
  readonly sshKeys: SshKeyEntry[];
  readonly dnsRecords: DnsRecord[];
  readonly dnssecEnabled: boolean;
  readonly transferLockEnabled: boolean;
  readonly hasEmailService: boolean;
  readonly lastBackup: { readonly timestamp: string; readonly verifiedRestorable: boolean } | null;
  readonly aboutToPerformDestructiveOp: boolean;
}

export interface InfraAssuranceContext {
  readonly projectId: string;
  readonly deployedUrl: string | null;
  readonly timestamp: string;
}

export interface InfraAssuranceInput {
  readonly repoFiles: ProjectFile[];
  readonly wayhost: WayhostInfrastructureConfig;
  readonly context: InfraAssuranceContext;
}

export interface InfraAssuranceReportData {
  readonly title: "Infrastructure Assurance Report";
  readonly projectId: string;
  readonly status: InfraAssuranceStatus;
  readonly riskScore: number;
  readonly violations: InfraViolation[];
  readonly recommendations: string[];
  readonly generatedAt: string;
}

export interface InfraAssuranceResult {
  readonly status: InfraAssuranceStatus;
  readonly riskScore: number;
  readonly patchedFiles: ProjectFile[];
  readonly violations: InfraViolation[];
  readonly recommendations: string[];
  readonly executionTime: string;
  readonly securityReport: InfraAssuranceReportData;
}
