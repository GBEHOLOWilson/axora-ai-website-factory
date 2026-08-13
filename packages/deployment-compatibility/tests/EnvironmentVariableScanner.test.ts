import assert from "node:assert/strict";
import { test } from "node:test";
import { EnvironmentVariableScanner } from "../EnvironmentVariableScanner";
import type { DeploymentProject } from "../types";

test("flags a used env var that is never declared", () => {
  const scanner = new EnvironmentVariableScanner();
  const project: DeploymentProject = {
    files: [{ path: "src/server.ts", content: "const key = process.env.STRIPE_KEY;" }],
    packageJson: {},
  };

  const result = scanner.scan(project);
  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0]!.category, "MISSING_ENV_VAR");
  assert.equal(result.violations[0]!.fixable, true);
});

test("does not flag a var declared in .env", () => {
  const scanner = new EnvironmentVariableScanner();
  const project: DeploymentProject = {
    files: [
      { path: "src/server.ts", content: "const key = process.env.STRIPE_KEY;" },
      { path: ".env", content: "STRIPE_KEY=sk_test_something\n" },
    ],
    packageJson: {},
  };

  const result = scanner.scan(project);
  assert.equal(result.violations.length, 0);
});

test("does not flag a var declared in docker-compose", () => {
  const scanner = new EnvironmentVariableScanner();
  const project: DeploymentProject = {
    files: [
      { path: "src/server.ts", content: "const dbUrl = process.env.DATABASE_URL;" },
      { path: "docker-compose.yml", content: "services:\n  app:\n    environment:\n      DATABASE_URL: postgres://...\n" },
    ],
    packageJson: {},
  };

  const result = scanner.scan(project);
  assert.equal(result.violations.length, 0);
});

test("appends a placeholder to an existing .env file", () => {
  const scanner = new EnvironmentVariableScanner();
  const project: DeploymentProject = {
    files: [
      { path: "src/server.ts", content: "const key = process.env.NEW_SECRET;" },
      { path: ".env", content: "EXISTING=1\n" },
    ],
    packageJson: {},
  };

  const result = scanner.scan(project);
  const envFile = result.project.files.find((f) => f.path === ".env")!;
  assert.match(envFile.content, /EXISTING=1/);
  assert.match(envFile.content, /NEW_SECRET=CHANGE_ME/);
});

test("creates a .env file when none exists", () => {
  const scanner = new EnvironmentVariableScanner();
  const project: DeploymentProject = {
    files: [{ path: "src/server.ts", content: "const key = process.env.NEW_SECRET;" }],
    packageJson: {},
  };

  const result = scanner.scan(project);
  const envFile = result.project.files.find((f) => f.path === ".env");
  assert.ok(envFile);
  assert.match(envFile!.content, /NEW_SECRET=CHANGE_ME/);
});
