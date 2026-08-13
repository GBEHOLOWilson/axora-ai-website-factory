import assert from "node:assert/strict";
import { test } from "node:test";
import { InjectionScanner } from "../InjectionScanner";
import type { GeneratedProject } from "../types";

function project(content: string): GeneratedProject {
  return { files: [{ path: "src/db.ts", content }] };
}

test("flags SQL built via template literal interpolation", () => {
  const scanner = new InjectionScanner();
  const result = scanner.scan(project("db.query(`SELECT * FROM users WHERE id = ${userId}`);"));

  assert.equal(result.violations.some((v) => v.category === "SQL_INJECTION"), true);
});

test("flags SQL built via string concatenation", () => {
  const scanner = new InjectionScanner();
  const result = scanner.scan(project('db.query("SELECT * FROM users WHERE id = " + userId);'));

  assert.equal(result.violations.some((v) => v.category === "SQL_INJECTION"), true);
});

test("does not flag a parameterized query", () => {
  const scanner = new InjectionScanner();
  const result = scanner.scan(project('db.query("SELECT * FROM users WHERE id = ?", [userId]);'));

  assert.equal(result.violations.some((v) => v.category === "SQL_INJECTION"), false);
});

test("flags command injection via execSync with interpolation", () => {
  const scanner = new InjectionScanner();
  const result = scanner.scan(project("execSync(`convert ${fileName} out.png`);"));

  assert.equal(result.violations.some((v) => v.category === "COMMAND_INJECTION"), true);
});

test("does not flag exec() called with a static string", () => {
  const scanner = new InjectionScanner();
  const result = scanner.scan(project('execSync("ls -la");'));

  assert.equal(result.violations.some((v) => v.category === "COMMAND_INJECTION"), false);
});

test("flags path traversal when reading a file path derived from request input", () => {
  const scanner = new InjectionScanner();
  const result = scanner.scan(project("fs.readFileSync(req.query.path);"));

  assert.equal(result.violations.some((v) => v.category === "PATH_TRAVERSAL"), true);
});

test("does not flag reading a fixed, hardcoded file path", () => {
  const scanner = new InjectionScanner();
  const result = scanner.scan(project('fs.readFileSync("./config/default.json");'));

  assert.equal(result.violations.some((v) => v.category === "PATH_TRAVERSAL"), false);
});
