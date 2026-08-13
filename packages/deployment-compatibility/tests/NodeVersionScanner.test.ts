import assert from "node:assert/strict";
import { test } from "node:test";
import { NodeVersionScanner } from "../NodeVersionScanner";
import type { DeploymentProject } from "../types";

function projectWithEngine(nodeEngine: string | undefined): DeploymentProject {
  return {
    files: [],
    packageJson: nodeEngine ? { engines: { node: nodeEngine } } : {},
  };
}

test("passes when the declared major version is supported", () => {
  const scanner = new NodeVersionScanner();
  const result = scanner.scan(projectWithEngine(">=20.0.0"), [18, 20, 22]);

  assert.equal(result.violations.length, 0);
});

test("flags an unsupported major version", () => {
  const scanner = new NodeVersionScanner();
  const result = scanner.scan(projectWithEngine("16.x"), [18, 20, 22]);

  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0]!.category, "NODE_VERSION_UNSUPPORTED");
  assert.equal(result.violations[0]!.fixable, false);
});

test("flags a missing engines.node declaration", () => {
  const scanner = new NodeVersionScanner();
  const result = scanner.scan(projectWithEngine(undefined), [18, 20, 22]);

  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0]!.severity, "MEDIUM");
});

test("accepts the exact boundary version", () => {
  const scanner = new NodeVersionScanner();
  const result = scanner.scan(projectWithEngine("22"), [18, 20, 22]);

  assert.equal(result.violations.length, 0);
});
