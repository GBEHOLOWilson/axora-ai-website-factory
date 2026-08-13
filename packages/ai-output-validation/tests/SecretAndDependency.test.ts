import assert from "node:assert/strict";
import { test } from "node:test";
import { SecretScanner } from "../SecretScanner";
import { DependencyGuard, createAllowlistChecker } from "../DependencyGuard";
import { OutputPolicy } from "../OutputPolicy";
import type { GeneratedProjectOutput } from "../types";

test("SecretScanner redacts a hardcoded API key", () => {
  const scanner = new SecretScanner();
  const output: GeneratedProjectOutput = {
    files: [{ path: "src/config.ts", content: 'const apiKey = "sk_test_FAKEFAKEFAKEFAKE0000EXAMPLE";' }],
    dependencies: [],
  };
  const result = scanner.scan(output);

  assert.equal(result.violations.some((v) => v.category === "HARDCODED_SECRET"), true);
  const cleaned = result.output as GeneratedProjectOutput;
  assert.equal(cleaned.files[0]!.content.includes("sk_test_FAKEFAKEFAKEFAKE0000EXAMPLE"), false);
});

test("SecretScanner leaves normal code untouched", () => {
  const scanner = new SecretScanner();
  const output: GeneratedProjectOutput = {
    files: [{ path: "src/Home.tsx", content: "export const Home = () => <h1>Welcome</h1>;" }],
    dependencies: [],
  };
  const result = scanner.scan(output);

  assert.equal(result.violations.length, 0);
});

test("DependencyGuard trusts allowlisted packages", async () => {
  const policy = new OutputPolicy().getPolicy("MEDIUM");
  const guard = new DependencyGuard(policy);
  const result = await guard.check({ files: [], dependencies: ["react", "tailwindcss"] });

  assert.equal(result.violations.length, 0);
});

test("DependencyGuard flags an unknown package as UNVERIFIED, not silently approved", async () => {
  const policy = new OutputPolicy().getPolicy("MEDIUM");
  const guard = new DependencyGuard(policy);
  const result = await guard.check({ files: [], dependencies: ["totally-hallucinated-pkg-42"] });

  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0]!.category, "HALLUCINATED_DEPENDENCY");
  assert.equal(result.violations[0]!.cleanable, false);
});

test("DependencyGuard accepts an injected custom registry checker", async () => {
  const policy = new OutputPolicy().getPolicy("MEDIUM");
  const customChecker = createAllowlistChecker([...policy.dependencyAllowlist, "some-internal-lib"]);
  const guard = new DependencyGuard(policy, customChecker);
  const result = await guard.check({ files: [], dependencies: ["some-internal-lib"] });

  assert.equal(result.violations.length, 0);
});
