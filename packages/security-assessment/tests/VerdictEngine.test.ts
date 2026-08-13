import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { VerdictEngine } from "../VerdictEngine.js";
import { ScoreNormalizer } from "../ScoreNormalizer.js";
import type { ILayerWeighting } from "../interfaces/index.js";
import type { UpstreamLayerResult, LayerName } from "../types/index.js";

const identityWeighting: ILayerWeighting = { weightFor: () => 1.0 };
const normalizer = new ScoreNormalizer(identityWeighting);

function result(
  layer: LayerName,
  status: UpstreamLayerResult["status"],
  violations: UpstreamLayerResult["violations"] = []
): UpstreamLayerResult {
  return {
    layer,
    status,
    scoreKind: "RISK",
    score: status === "PASS" ? 0 : 30,
    violations,
    recommendations: [],
    executionTime: "1ms",
  };
}

describe("VerdictEngine", () => {
  test("GO when every layer PASSes with no violations", () => {
    const engine = new VerdictEngine();
    const raw = [result("PromptSecurity", "PASS"), result("CodeSecurity", "PASS")];
    const { verdict, blockingLayers } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
    assert.equal(verdict, "GO");
    assert.deepEqual(blockingLayers, []);
  });

  test("GO_WITH_WARNINGS when CLEANED but a violation remains unfixed", () => {
    const engine = new VerdictEngine();
    const raw = [
      result("RuntimeSecurity", "CLEANED", [
        { category: "RATE_LIMITING", severity: "LOW", detail: "no rate limiter configured", autoFixable: false, fixed: false },
      ]),
    ];
    const { verdict } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
    assert.equal(verdict, "GO_WITH_WARNINGS");
  });

  test("GO when CLEANED and every violation was actually fixed", () => {
    const engine = new VerdictEngine();
    const raw = [
      result("CodeSecurity", "CLEANED", [
        { category: "COOKIE_CONFIG", severity: "MEDIUM", detail: "missing HttpOnly", autoFixable: true, fixed: true },
      ]),
    ];
    const { verdict } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
    assert.equal(verdict, "GO");
  });

  test("NO_GO when any layer is BLOCKED, and it is named in blockingLayers", () => {
    const engine = new VerdictEngine();
    const raw = [result("PromptSecurity", "PASS"), result("BuildSecurity", "BLOCKED")];
    const { verdict, blockingLayers } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
    assert.equal(verdict, "NO_GO");
    assert.deepEqual(blockingLayers, ["BuildSecurity"]);
  });

  test("an unresolved RETRY is treated as blocking, not waved through", () => {
    const engine = new VerdictEngine();
    const raw = [result("AIOutputValidation", "RETRY")];
    const { verdict, blockingLayers } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
    assert.equal(verdict, "NO_GO");
    assert.deepEqual(blockingLayers, ["AIOutputValidation"]);
  });

  test("high risk score alone (no BLOCKED status) never causes NO_GO", () => {
    const engine = new VerdictEngine();
    const raw: UpstreamLayerResult[] = [
      {
        layer: "CodeSecurity",
        status: "CLEANED",
        scoreKind: "RISK",
        score: 99,
        violations: [{ category: "XSS", severity: "CRITICAL", detail: "isolated and removed", autoFixable: true, fixed: true }],
        recommendations: [],
        executionTime: "1ms",
      },
    ];
    const { verdict } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
    assert.notEqual(verdict, "NO_GO");
  });
});
