import assert from "node:assert/strict";
import { test } from "node:test";
import { PortConfigurationScanner } from "../PortConfigurationScanner";
import { ExportModeScanner } from "../ExportModeScanner";
import { DeploymentPolicy } from "../DeploymentPolicy";
import type { DeploymentProject } from "../types";

const policy = new DeploymentPolicy().getPolicy();

// --- PortConfigurationScanner ---------------------------------------------

test("no-op for the static offer regardless of declared port", () => {
  const scanner = new PortConfigurationScanner(policy);
  const project: DeploymentProject = { files: [], packageJson: {} };

  assert.equal(scanner.scan(project, 8080, "static").violations.length, 0);
});

test("passes when the declared port already matches the offer's expectation", () => {
  const scanner = new PortConfigurationScanner(policy);
  const project: DeploymentProject = {
    files: [{ path: "src/server.ts", content: "app.listen(3000);" }],
    packageJson: {},
  };

  assert.equal(scanner.scan(project, 3000, "ssr").violations.length, 0);
});

test("rewrites a mismatched port and reports it as fixable", () => {
  const scanner = new PortConfigurationScanner(policy);
  const project: DeploymentProject = {
    files: [{ path: "src/server.ts", content: "app.listen(8080);" }],
    packageJson: {},
  };

  const result = scanner.scan(project, 8080, "ssr");
  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0]!.fixable, true);
  assert.match(result.project.files[0]!.content, /\.listen\(\s*3000\)/);
});

test("flags as non-fixable when the port could not be located in source", () => {
  const scanner = new PortConfigurationScanner(policy);
  const project: DeploymentProject = {
    files: [{ path: "src/server.ts", content: "// port configured via infrastructure, not in code" }],
    packageJson: {},
  };

  const result = scanner.scan(project, 8080, "ssr");
  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0]!.fixable, false);
});

// --- ExportModeScanner -----------------------------------------------------

test("flags SSR code selected against the static offer as non-fixable CRITICAL", () => {
  const scanner = new ExportModeScanner();
  const project: DeploymentProject = {
    files: [{ path: "src/pages/api/hello.ts", content: "export default function handler() {}" }],
    packageJson: {},
  };

  const result = scanner.scan(project, "static");
  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0]!.severity, "CRITICAL");
  assert.equal(result.violations[0]!.fixable, false);
});

test("does not flag a static project against the static offer", () => {
  const scanner = new ExportModeScanner();
  const project: DeploymentProject = {
    files: [{ path: "src/App.tsx", content: "export default function App() { return null; }" }],
    packageJson: {},
  };

  assert.equal(scanner.scan(project, "static").violations.length, 0);
});

test("flags a fully static project against a container offer as low-severity, non-blocking", () => {
  const scanner = new ExportModeScanner();
  const project: DeploymentProject = {
    files: [{ path: "src/App.tsx", content: "export default function App() { return null; }" }],
    packageJson: {},
  };

  const result = scanner.scan(project, "container");
  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0]!.severity, "LOW");
});

test("does not flag an SSR project against the ssr offer", () => {
  const scanner = new ExportModeScanner();
  const project: DeploymentProject = {
    files: [{ path: "src/pages/api/hello.ts", content: "export default function handler() {}" }],
    packageJson: {},
  };

  assert.equal(scanner.scan(project, "ssr").violations.length, 0);
});
