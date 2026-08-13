import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { FirewallPolicyScanner } from "../FirewallPolicyScanner.js";
import { SshKeyHygieneScanner } from "../SshKeyHygieneScanner.js";
import { DomainSecurityScanner } from "../DomainSecurityScanner.js";
import { BackupReadinessScanner } from "../BackupReadinessScanner.js";
import type { FirewallRule, SshKeyEntry, DnsRecord } from "../types/index.js";

describe("FirewallPolicyScanner", () => {
  test("flags SSH open to the whole internet", () => {
    const rules: FirewallRule[] = [
      { direction: "INBOUND", protocol: "TCP", port: "22", source: "0.0.0.0/0", action: "ALLOW", label: "ssh-open" },
    ];
    const violations = new FirewallPolicyScanner().scan(rules);
    assert.ok(violations.some((v) => v.category === "FIREWALL_SSH_OPEN_TO_INTERNET"));
  });

  test("does not flag SSH restricted to an admin CIDR", () => {
    const rules: FirewallRule[] = [
      { direction: "INBOUND", protocol: "TCP", port: "22", source: "203.0.113.4/32", action: "ALLOW", label: "ssh-admin" },
    ];
    const violations = new FirewallPolicyScanner().scan(rules);
    assert.equal(violations.filter((v) => v.category === "FIREWALL_SSH_OPEN_TO_INTERNET").length, 0);
  });

  test("HTTP/HTTPS open to 0.0.0.0/0 is fine (public site)", () => {
    const rules: FirewallRule[] = [
      { direction: "INBOUND", protocol: "TCP", port: "80", source: "0.0.0.0/0", action: "ALLOW", label: "http" },
      { direction: "INBOUND", protocol: "TCP", port: "443", source: "0.0.0.0/0", action: "ALLOW", label: "https" },
    ];
    const violations = new FirewallPolicyScanner().scan(rules);
    assert.deepEqual(violations, []);
  });

  test("flags a database port exposed publicly", () => {
    const rules: FirewallRule[] = [
      { direction: "INBOUND", protocol: "TCP", port: "5432", source: "0.0.0.0/0", action: "ALLOW", label: "postgres-open" },
    ];
    const violations = new FirewallPolicyScanner().scan(rules);
    assert.ok(violations.some((v) => v.category === "FIREWALL_DB_PORT_PUBLIC"));
  });
});

describe("SshKeyHygieneScanner", () => {
  test("flags uploaded private key material", () => {
    const keys: SshKeyEntry[] = [
      { name: "oops-private", isPrivateKeyMaterial: true, ownerStillActive: true, lastUsedDaysAgo: 1 },
    ];
    const violations = new SshKeyHygieneScanner().scan(keys);
    assert.ok(violations.some((v) => v.category === "SSH_PRIVATE_KEY_UPLOADED" && v.severity === "CRITICAL"));
  });

  test("flags a key belonging to a departed collaborator", () => {
    const keys: SshKeyEntry[] = [
      { name: "ex-collaborator", isPrivateKeyMaterial: false, ownerStillActive: false, lastUsedDaysAgo: 3 },
    ];
    const violations = new SshKeyHygieneScanner().scan(keys);
    assert.ok(violations.some((v) => v.category === "SSH_KEY_UNNAMED_OR_STALE" && v.severity === "HIGH"));
  });

  test("a fresh, active, public key raises no violation", () => {
    const keys: SshKeyEntry[] = [
      { name: "ahmad-laptop-2026", isPrivateKeyMaterial: false, ownerStillActive: true, lastUsedDaysAgo: 2 },
    ];
    assert.deepEqual(new SshKeyHygieneScanner().scan(keys), []);
  });
});

describe("DomainSecurityScanner", () => {
  test("flags missing email auth records only when email service is enabled", () => {
    const records: DnsRecord[] = [{ type: "A", name: "@", value: "192.0.2.10" }];
    const withEmail = new DomainSecurityScanner().scan({
      records,
      dnssecEnabled: true,
      transferLockEnabled: true,
      hasEmailService: true,
    });
    assert.ok(withEmail.some((v) => v.category === "DNS_MISSING_EMAIL_AUTH_RECORDS"));

    const withoutEmail = new DomainSecurityScanner().scan({
      records,
      dnssecEnabled: true,
      transferLockEnabled: true,
      hasEmailService: false,
    });
    assert.equal(withoutEmail.filter((v) => v.category === "DNS_MISSING_EMAIL_AUTH_RECORDS").length, 0);
  });

  test("well-configured domain with email raises nothing", () => {
    const records: DnsRecord[] = [
      { type: "MX", name: "@", value: "mail.wayhost.cloud" },
      { type: "TXT", name: "@", value: "v=spf1 include:wayhost.cloud ~all" },
    ];
    const violations = new DomainSecurityScanner().scan({
      records,
      dnssecEnabled: true,
      transferLockEnabled: true,
      hasEmailService: true,
    });
    assert.deepEqual(violations, []);
  });
});

describe("BackupReadinessScanner", () => {
  test("no destructive op planned → no check performed", () => {
    const violations = new BackupReadinessScanner().scan({ aboutToPerformDestructiveOp: false, lastBackup: null });
    assert.deepEqual(violations, []);
  });

  test("destructive op planned with no backup → CRITICAL", () => {
    const violations = new BackupReadinessScanner().scan({ aboutToPerformDestructiveOp: true, lastBackup: null });
    assert.equal(violations[0]!.severity, "CRITICAL");
  });

  test("backup exists but not verified restorable → HIGH", () => {
    const violations = new BackupReadinessScanner().scan({
      aboutToPerformDestructiveOp: true,
      lastBackup: { timestamp: new Date().toISOString(), verifiedRestorable: false },
    });
    assert.equal(violations[0]!.severity, "HIGH");
  });

  test("recent, verified backup → no violation", () => {
    const violations = new BackupReadinessScanner().scan({
      aboutToPerformDestructiveOp: true,
      lastBackup: { timestamp: new Date().toISOString(), verifiedRestorable: true },
    });
    assert.deepEqual(violations, []);
  });
});
