import assert from "node:assert/strict";
import { test } from "node:test";
import { BuildStartScriptScanner } from "../BuildStartScriptScanner";
import { StaticAssetScanner } from "../StaticAssetScanner";
import type { DeploymentProject } from "../types";

// --- BuildStartScriptScanner ---------------------------------------------

test("passes when both build and start scripts are present and non-empty", () => {
  const scanner = new BuildStartScriptScanner();
  const project: DeploymentProject = {
    files: [],
    packageJson: { scripts: { build: "next build", start: "next start" } },
  };

  assert.equal(scanner.scan(project).violations.length, 0);
});

test("flags a missing build script", () => {
  const scanner = new BuildStartScriptScanner();
  const project: DeploymentProject = { files: [], packageJson: { scripts: { start: "next start" } } };

  const violations = scanner.scan(project).violations;
  assert.equal(violations.some((v) => v.category === "MISSING_BUILD_SCRIPT"), true);
});

test("flags an empty start script", () => {
  const scanner = new BuildStartScriptScanner();
  const project: DeploymentProject = { files: [], packageJson: { scripts: { build: "next build", start: "" } } };

  const violations = scanner.scan(project).violations;
  assert.equal(violations.some((v) => v.category === "MISSING_START_SCRIPT"), true);
});

test("flags both when scripts object is entirely absent", () => {
  const scanner = new BuildStartScriptScanner();
  const project: DeploymentProject = { files: [], packageJson: {} };

  const violations = scanner.scan(project).violations;
  assert.equal(violations.length, 2);
  assert.equal(violations.every((v) => v.fixable === false), true);
});

// --- StaticAssetScanner ---------------------------------------------------

test("passes when a relative asset import resolves to a real file", () => {
  const scanner = new StaticAssetScanner();
  const project: DeploymentProject = {
    files: [
      { path: "src/components/Logo.tsx", content: 'import logo from "./logo.svg";' },
      { path: "src/components/logo.svg", content: "<svg></svg>" },
    ],
    packageJson: {},
  };

  assert.equal(scanner.scan(project).violations.length, 0);
});

test("flags a relative asset import that resolves to nothing", () => {
  const scanner = new StaticAssetScanner();
  const project: DeploymentProject = {
    files: [{ path: "src/components/Logo.tsx", content: 'import logo from "./logo.svg";' }],
    packageJson: {},
  };

  const violations = scanner.scan(project).violations;
  assert.equal(violations.length, 1);
  assert.equal(violations[0]!.category, "BROKEN_ASSET_REFERENCE");
});

test("resolves an absolute /public-style asset reference", () => {
  const scanner = new StaticAssetScanner();
  const project: DeploymentProject = {
    files: [
      { path: "src/Hero.tsx", content: '<img src="/images/hero.png" />' },
      { path: "public/images/hero.png", content: "" },
    ],
    packageJson: {},
  };

  assert.equal(scanner.scan(project).violations.length, 0);
});

test("flags a broken absolute asset reference", () => {
  const scanner = new StaticAssetScanner();
  const project: DeploymentProject = {
    files: [{ path: "src/Hero.tsx", content: '<img src="/images/missing.png" />' }],
    packageJson: {},
  };

  assert.equal(scanner.scan(project).violations.length, 1);
});
