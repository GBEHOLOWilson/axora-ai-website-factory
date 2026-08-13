import assert from "node:assert/strict";
import { test } from "node:test";
import { CryptoWeaknessScanner } from "../CryptoWeaknessScanner";
import { SecretScanner } from "../SecretScanner";
import { PrototypePollutionScanner } from "../PrototypePollutionScanner";
import type { GeneratedProject } from "../types";

function project(content: string): GeneratedProject {
  return { files: [{ path: "src/auth.ts", content }] };
}

// --- CryptoWeaknessScanner ---------------------------------------------

test("flags Math.random() used to build a session token", () => {
  const scanner = new CryptoWeaknessScanner();
  const result = scanner.scan(project("const sessionToken = Math.random().toString(36);"));

  assert.equal(result.violations.some((v) => v.category === "WEAK_RANDOM"), true);
});

test("does not flag Math.random() in an unrelated, non-security context", () => {
  const scanner = new CryptoWeaknessScanner();
  const result = scanner.scan(project("const jitterMs = Math.random() * 100;"));

  assert.equal(result.violations.some((v) => v.category === "WEAK_RANDOM"), false);
});

test("flags createHash('md5')", () => {
  const scanner = new CryptoWeaknessScanner();
  const result = scanner.scan(project('const hash = crypto.createHash("md5").update(data).digest("hex");'));

  assert.equal(result.violations.some((v) => v.category === "WEAK_HASH"), true);
});

test("does not flag createHash('sha256')", () => {
  const scanner = new CryptoWeaknessScanner();
  const result = scanner.scan(project('const hash = crypto.createHash("sha256").update(data).digest("hex");'));

  assert.equal(result.violations.some((v) => v.category === "WEAK_HASH"), false);
});

// --- SecretScanner (2nd pass) -------------------------------------------

test("redacts a hardcoded secret reintroduced by a Project Builder template", () => {
  const scanner = new SecretScanner();
  const result = scanner.scan(project('const defaultApiKey = "sk_test_FAKEFAKEFAKEFAKE0000EXAMPLE";'));

  assert.equal(result.violations.some((v) => v.category === "HARDCODED_SECRET"), true);
  assert.equal(result.project.files[0]!.content.includes("sk_test_FAKEFAKEFAKEFAKE0000EXAMPLE"), false);
});

// --- PrototypePollutionScanner -------------------------------------------

test("flags Object.assign merging req.body directly", () => {
  const scanner = new PrototypePollutionScanner();
  const result = scanner.scan(project("Object.assign(userSettings, req.body);"));

  assert.equal(result.violations.some((v) => v.category === "PROTOTYPE_POLLUTION"), true);
});

test("flags a dynamic key assignment from req.body", () => {
  const scanner = new PrototypePollutionScanner();
  const result = scanner.scan(project("config[req.body.key] = req.body.value;"));

  assert.equal(result.violations.some((v) => v.category === "PROTOTYPE_POLLUTION"), true);
});

test("does not flag a merge of two locally-defined objects", () => {
  const scanner = new PrototypePollutionScanner();
  const result = scanner.scan(project("Object.assign(defaults, overrides);"));

  assert.equal(result.violations.some((v) => v.category === "PROTOTYPE_POLLUTION"), false);
});
