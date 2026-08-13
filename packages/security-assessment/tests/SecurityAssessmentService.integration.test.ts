import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createSecurityAssessmentService } from "../index.js";
import type { UpstreamLayerResult, SecurityAssessmentInput } from "../types/index.js";

function baseLayer(overrides: Partial<UpstreamLayerResult> & { layer: UpstreamLayerResult["layer"] }): UpstreamLayerResult {
  return {
    status: "PASS",
    scoreKind: "RISK",
    score: 0,
    violations: [],
    recommendations: [],
    executionTime: "1ms",
    ...overrides,
  };
}

const context = { projectId: "tech-one-demo", projectType: "landing-page", sector: "generic-tpe" };

describe("SecurityAssessmentService — end to end", () => {
  test("all seven layers clean → GO, zero violations, low risk", () => {
    const service = createSecurityAssessmentService();
    const layers: UpstreamLayerResult[] = [
      baseLayer({ layer: "PromptSecurity" }),
      baseLayer({ layer: "AIOutputValidation" }),
      baseLayer({ layer: "CodeSecurity" }),
      baseLayer({ layer: "BuildSecurity" }),
      baseLayer({ layer: "ImageSecurity" }),
      baseLayer({ layer: "DeploymentCompatibility", scoreKind: "READINESS", score: 100 }),
      baseLayer({ layer: "RuntimeSecurity" }),
    ];
    const input: SecurityAssessmentInput = { layerResults: layers, context };
    const result = service.assess(input);

    assert.equal(result.verdict, "GO");
    assert.equal(result.totalViolations, 0);
    assert.equal(result.blockingLayers.length, 0);
    assert.ok(result.globalRiskScore < 10);
  });

  test("realistic mixed run: 96% Wayhost readiness contributes only ~4 risk points, not 96", () => {
    const service = createSecurityAssessmentService();
    const layers: UpstreamLayerResult[] = [
      baseLayer({ layer: "PromptSecurity" }),
      baseLayer({ layer: "AIOutputValidation" }),
      baseLayer({
        layer: "CodeSecurity",
        status: "CLEANED",
        score: 15,
        violations: [
          { category: "COOKIE_CONFIG", severity: "MEDIUM", detail: "missing HttpOnly", autoFixable: true, fixed: true },
        ],
      }),
      baseLayer({ layer: "BuildSecurity" }),
      baseLayer({ layer: "ImageSecurity" }),
      baseLayer({ layer: "DeploymentCompatibility", scoreKind: "READINESS", score: 96 }),
      baseLayer({
        layer: "RuntimeSecurity",
        status: "CLEANED",
        score: 10,
        violations: [
          { category: "RATE_LIMITING", severity: "LOW", detail: "no rate limiter configured", autoFixable: false, fixed: false },
        ],
      }),
    ];
    const input: SecurityAssessmentInput = { layerResults: layers, context };
    const result = service.assess(input);

    const deploymentSummary = result.layerResults.find((l) => l.layer === "DeploymentCompatibility");
    assert.ok(deploymentSummary);
    assert.equal(deploymentSummary!.score, 96);
    assert.equal(deploymentSummary!.normalizedRisk, 4);

    // No BLOCKED layer, but the rate-limiting item was never fixed → warnings, not GO.
    assert.equal(result.verdict, "GO_WITH_WARNINGS");
    assert.equal(result.totalViolations, 2);
    assert.equal(result.autoFixedCount, 1);
    assert.equal(result.remainingCount, 1);

    // The dominant contribution must come from CodeSecurity's risk, not from the
    // (already-low, post-inversion) DeploymentCompatibility contribution.
    assert.ok(result.globalRiskScore < 30);
  });

  test("one BLOCKED layer anywhere → NO_GO, named explicitly, regardless of other layers", () => {
    const service = createSecurityAssessmentService();
    const layers: UpstreamLayerResult[] = [
      baseLayer({ layer: "PromptSecurity" }),
      baseLayer({ layer: "AIOutputValidation" }),
      baseLayer({ layer: "CodeSecurity" }),
      baseLayer({
        layer: "BuildSecurity",
        status: "BLOCKED",
        score: 95,
        violations: [
          { category: "VULNERABLE_DEPENDENCY", severity: "CRITICAL", detail: "known CVE in direct dependency", autoFixable: false, fixed: false },
        ],
      }),
      baseLayer({ layer: "ImageSecurity" }),
      baseLayer({ layer: "DeploymentCompatibility", scoreKind: "READINESS", score: 100 }),
      baseLayer({ layer: "RuntimeSecurity" }),
    ];
    const input: SecurityAssessmentInput = { layerResults: layers, context };
    const result = service.assess(input);

    assert.equal(result.verdict, "NO_GO");
    assert.deepEqual(result.blockingLayers, ["BuildSecurity"]);
    assert.match(result.reportMarkdown, /NO_GO/);
    assert.match(result.reportMarkdown, /BuildSecurity/);
  });

  test("Markdown report contains the key figures for the pitch appendix", () => {
    const service = createSecurityAssessmentService();
    const layers: UpstreamLayerResult[] = [
      baseLayer({ layer: "PromptSecurity" }),
      baseLayer({ layer: "AIOutputValidation" }),
      baseLayer({ layer: "CodeSecurity" }),
      baseLayer({ layer: "BuildSecurity" }),
      baseLayer({ layer: "ImageSecurity" }),
      baseLayer({ layer: "DeploymentCompatibility", scoreKind: "READINESS", score: 90 }),
      baseLayer({ layer: "RuntimeSecurity" }),
    ];
    const result = service.assess({ layerResults: layers, context });

    assert.match(result.reportMarkdown, /# Security Assessment Report/);
    assert.match(result.reportMarkdown, /Verdict : GO/);
    assert.match(result.reportMarkdown, /Score de risque global/);
    assert.match(result.reportMarkdown, /Chronologie par couche/);
  });

  test("empty layer input does not throw and resolves to GO with zero risk", () => {
    const service = createSecurityAssessmentService();
    const result = service.assess({ layerResults: [], context });
    assert.equal(result.verdict, "GO");
    assert.equal(result.globalRiskScore, 0);
    assert.equal(result.timeline.length, 0);
  });

  test("executionTimeMs is recorded and non-negative", () => {
    const service = createSecurityAssessmentService();
    const result = service.assess({ layerResults: [baseLayer({ layer: "PromptSecurity" })], context });
    assert.ok(result.executionTimeMs >= 0);
  });
});
