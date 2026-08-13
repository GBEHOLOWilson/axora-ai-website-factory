import assert from "node:assert/strict";
import { test } from "node:test";
import { ConfigSecurityScanner } from "../ConfigSecurityScanner";
import { CodeSecurityPolicy } from "../CodeSecurityPolicy";
import type { GeneratedProject } from "../types";

function project(content: string): GeneratedProject {
  return { files: [{ path: "src/server.ts", content }] };
}

const policy = new CodeSecurityPolicy().getPolicy("MEDIUM");

test("replaces a wildcard CORS header with the trusted origin", () => {
  const scanner = new ConfigSecurityScanner(policy);
  const result = scanner.scan(project('res.setHeader("Access-Control-Allow-Origin", "*");'));

  assert.equal(result.violations.some((v) => v.category === "CORS_WILDCARD"), true);
  assert.equal(result.project.files[0]!.content.includes('"*"'), false);
  assert.equal(result.project.files[0]!.content.includes(policy.trustedCorsOrigin), true);
});

test("replaces a wildcard CORS option", () => {
  const scanner = new ConfigSecurityScanner(policy);
  const result = scanner.scan(project("app.use(cors({ origin: '*' }));"));

  assert.equal(result.violations.some((v) => v.category === "CORS_WILDCARD"), true);
});

test("does not flag a non-wildcard CORS origin", () => {
  const scanner = new ConfigSecurityScanner(policy);
  const result = scanner.scan(project("app.use(cors({ origin: 'https://myapp.com' }));"));

  assert.equal(result.violations.some((v) => v.category === "CORS_WILDCARD"), false);
});

test("adds missing cookie security flags", () => {
  const scanner = new ConfigSecurityScanner(policy);
  const result = scanner.scan(project('res.cookie("session", token);'));

  assert.equal(result.violations.some((v) => v.category === "INSECURE_COOKIE"), true);
  const cleaned = result.project.files[0]!.content;
  assert.match(cleaned, /httpOnly:\s*true/);
  assert.match(cleaned, /secure:\s*true/);
  assert.match(cleaned, /sameSite/);
});

test("does not flag a cookie call that already has all three flags", () => {
  const scanner = new ConfigSecurityScanner(policy);
  const result = scanner.scan(
    project('res.cookie("session", token, { httpOnly: true, secure: true, sameSite: "strict" });'),
  );

  assert.equal(result.violations.some((v) => v.category === "INSECURE_COOKIE"), false);
});

test("only adds the flags that are actually missing", () => {
  const scanner = new ConfigSecurityScanner(policy);
  const result = scanner.scan(project('res.cookie("session", token, { httpOnly: true });'));

  const cleaned = result.project.files[0]!.content;
  assert.match(cleaned, /secure:\s*true/);
  assert.match(cleaned, /sameSite/);
});
