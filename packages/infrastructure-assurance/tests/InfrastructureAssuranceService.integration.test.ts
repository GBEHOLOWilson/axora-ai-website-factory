import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { DastProbe } from "../DastProbe.js";
import { CiCdPipelineVerifier } from "../CiCdPipelineVerifier.js";
import { FirewallPolicyScanner } from "../FirewallPolicyScanner.js";
import { SshKeyHygieneScanner } from "../SshKeyHygieneScanner.js";
import { DomainSecurityScanner } from "../DomainSecurityScanner.js";
import { BackupReadinessScanner } from "../BackupReadinessScanner.js";
import { DefaultInfrastructureAssurancePolicy } from "../InfrastructureAssurancePolicy.js";
import { ConsoleInfrastructureAssuranceLogger } from "../InfrastructureAssuranceLogger.js";
import { InfrastructureAssuranceReport } from "../InfrastructureAssuranceReport.js";
import { InfrastructureAssuranceService } from "../InfrastructureAssuranceService.js";
import type { IHttpProbeClient, ProbeResponse, WayhostInfrastructureConfig, InfraAssuranceInput } from "../types/index.js";

function okResponse(): ProbeResponse {
  return {
    status: 404,
    headers: {},
    bodySample: "",
    finalUrl: "https://tech-one-demo.wayhost.cloud/",
  };
}

const alwaysCleanClient: IHttpProbeClient = {
  get: async (url) => {
    if (url === "https://tech-one-demo.wayhost.cloud") {
      return {
        status: 200,
        headers: {
          "content-security-policy": "default-src 'self'",
          "x-frame-options": "DENY",
          "x-content-type-options": "nosniff",
          "referrer-policy": "no-referrer",
        },
        bodySample: "<html>ok</html>",
        finalUrl: url,
      };
    }
    return okResponse();
  },
};

function buildService(client: IHttpProbeClient): InfrastructureAssuranceService {
  return new InfrastructureAssuranceService(
    new DastProbe(client),
    new CiCdPipelineVerifier(),
    new FirewallPolicyScanner(),
    new SshKeyHygieneScanner(),
    new DomainSecurityScanner(),
    new BackupReadinessScanner(),
    new DefaultInfrastructureAssurancePolicy(),
    new ConsoleInfrastructureAssuranceLogger(),
    new InfrastructureAssuranceReport()
  );
}

function cleanWayhostConfig(): WayhostInfrastructureConfig {
  return {
    firewallRules: [
      { direction: "INBOUND", protocol: "TCP", port: "22", source: "203.0.113.4/32", action: "ALLOW", label: "ssh-admin" },
      { direction: "INBOUND", protocol: "TCP", port: "443", source: "0.0.0.0/0", action: "ALLOW", label: "https" },
    ],
    sshKeys: [{ name: "ahmad-laptop-2026", isPrivateKeyMaterial: false, ownerStillActive: true, lastUsedDaysAgo: 3 }],
    dnsRecords: [{ type: "A", name: "@", value: "192.0.2.10" }],
    dnssecEnabled: true,
    transferLockEnabled: true,
    hasEmailService: false,
    lastBackup: null,
    aboutToPerformDestructiveOp: false,
  };
}

describe("InfrastructureAssuranceService — end to end", () => {
  test("fully clean state → PASS, zero violations", async () => {
    const service = buildService(alwaysCleanClient);
    const input: InfraAssuranceInput = {
      repoFiles: [{ path: ".gitlab-ci.yml", content: "stages: [secret_detection, sast, sca, dast]" }],
      wayhost: cleanWayhostConfig(),
      context: { projectId: "tech-one-demo", deployedUrl: "https://tech-one-demo.wayhost.cloud", timestamp: new Date().toISOString() },
    };
    const result = await service.assess(input);
    assert.equal(result.status, "PASS");
    assert.equal(result.violations.length, 0);
    assert.equal(result.riskScore, 0);
  });

  test("missing CI/CD pipeline → auto-scaffolded, status CLEANED (not blocking)", async () => {
    const service = buildService(alwaysCleanClient);
    const input: InfraAssuranceInput = {
      repoFiles: [{ path: "package.json", content: "{}" }],
      wayhost: cleanWayhostConfig(),
      context: { projectId: "tech-one-demo", deployedUrl: "https://tech-one-demo.wayhost.cloud", timestamp: new Date().toISOString() },
    };
    const result = await service.assess(input);
    assert.equal(result.status, "CLEANED");
    assert.equal(result.patchedFiles.length, 1);
    assert.equal(result.patchedFiles[0]!.path, ".gitlab-ci.yml");
  });

  test("SSH open to the internet → BLOCKED, not auto-fixable", async () => {
    const service = buildService(alwaysCleanClient);
    const wayhost = cleanWayhostConfig();
    const withOpenSsh: WayhostInfrastructureConfig = {
      ...wayhost,
      firewallRules: [
        { direction: "INBOUND", protocol: "TCP", port: "22", source: "0.0.0.0/0", action: "ALLOW", label: "ssh-open" },
      ],
    };
    const result = await service.assess({
      repoFiles: [{ path: ".gitlab-ci.yml", content: "stages: [secret_detection, sast, sca, dast]" }],
      wayhost: withOpenSsh,
      context: { projectId: "tech-one-demo", deployedUrl: null, timestamp: new Date().toISOString() },
    });
    assert.equal(result.status, "BLOCKED");
    assert.ok(result.violations.some((v) => v.category === "FIREWALL_SSH_OPEN_TO_INTERNET"));
  });

  test("sensitive path exposed on the live site (DAST) → BLOCKED", async () => {
    const leakyClient: IHttpProbeClient = {
      get: async (url) => (url.endsWith("/.env") ? { ...okResponse(), status: 200 } : okResponse()),
    };
    const service = buildService(leakyClient);
    const result = await service.assess({
      repoFiles: [{ path: ".gitlab-ci.yml", content: "stages: [secret_detection, sast, sca, dast]" }],
      wayhost: cleanWayhostConfig(),
      context: { projectId: "tech-one-demo", deployedUrl: "https://tech-one-demo.wayhost.cloud", timestamp: new Date().toISOString() },
    });
    assert.equal(result.status, "BLOCKED");
    assert.ok(result.violations.some((v) => v.category === "DAST_SENSITIVE_PATH_EXPOSED"));
  });

  test("destructive op with no backup → BLOCKED", async () => {
    const service = buildService(alwaysCleanClient);
    const wayhost = cleanWayhostConfig();
    const result = await service.assess({
      repoFiles: [{ path: ".gitlab-ci.yml", content: "stages: [secret_detection, sast, sca, dast]" }],
      wayhost: { ...wayhost, aboutToPerformDestructiveOp: true, lastBackup: null },
      context: { projectId: "tech-one-demo", deployedUrl: null, timestamp: new Date().toISOString() },
    });
    assert.equal(result.status, "BLOCKED");
    assert.ok(result.violations.some((v) => v.category === "BACKUP_MISSING_OR_STALE"));
  });

  test("only low-severity DNSSEC finding → CLEANED, not BLOCKED", async () => {
    const service = buildService(alwaysCleanClient);
    const wayhost = cleanWayhostConfig();
    const result = await service.assess({
      repoFiles: [{ path: ".gitlab-ci.yml", content: "stages: [secret_detection, sast, sca, dast]" }],
      wayhost: { ...wayhost, dnssecEnabled: false },
      context: { projectId: "tech-one-demo", deployedUrl: null, timestamp: new Date().toISOString() },
    });
    assert.equal(result.status, "CLEANED");
    assert.ok(result.violations.some((v) => v.category === "DNS_MISSING_DNSSEC"));
  });

  test("no deployedUrl → DAST is skipped without error", async () => {
    const service = buildService(alwaysCleanClient);
    const result = await service.assess({
      repoFiles: [{ path: ".gitlab-ci.yml", content: "stages: [secret_detection, sast, sca, dast]" }],
      wayhost: cleanWayhostConfig(),
      context: { projectId: "tech-one-demo", deployedUrl: null, timestamp: new Date().toISOString() },
    });
    assert.equal(result.status, "PASS");
  });

  test("report renderer produces readable output", async () => {
    const service = buildService(alwaysCleanClient);
    const wayhost = cleanWayhostConfig();
    const result = await service.assess({
      repoFiles: [{ path: "package.json", content: "{}" }],
      wayhost: { ...wayhost, dnssecEnabled: false },
      context: { projectId: "tech-one-demo", deployedUrl: null, timestamp: new Date().toISOString() },
    });
    const text = service.renderReport(result.securityReport);
    assert.match(text, /Infrastructure Assurance Report/);
    assert.match(text, /Décision : CLEANED/);
  });
});
