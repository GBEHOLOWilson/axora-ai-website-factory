import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { ScoreNormalizer } from "../ScoreNormalizer.js";
import type { ILayerWeighting } from "../interfaces/index.js";
import type { UpstreamLayerResult, LayerName } from "../types/index.js";

const identityWeighting: ILayerWeighting = { weightFor: () => 1.0 };

function riskResult(layer: LayerName, score: number, overrides: Partial<UpstreamLayerResult> = {}): UpstreamLayerResult {
  return {
    layer,
    status: "PASS",
    scoreKind: "RISK",
    score,
    violations: [],
    recommendations: [],
    executionTime: "1ms",
    ...overrides,
  };
}

function readinessResult(layer: LayerName, score: number, overrides: Partial<UpstreamLayerResult> = {}): UpstreamLayerResult {
  return {
    layer,
    status: "PASS",
    scoreKind: "READINESS",
    score,
    violations: [],
    recommendations: [],
    executionTime: "1ms",
    ...overrides,
  };
}

describe("ScoreNormalizer", () => {
  test("RISK layers pass through unchanged", () => {
    const normalizer = new ScoreNormalizer(identityWeighting);
    const result = normalizer.normalize(riskResult("PromptSecurity", 40));
    assert.equal(result.normalizedRisk, 40);
  });

  test("READINESS layers are inverted: high readiness = low risk", () => {
    const normalizer = new ScoreNormalizer(identityWeighting);
    const result = normalizer.normalize(readinessResult("DeploymentCompatibility", 96));
    assert.equal(result.normalizedRisk, 4);
  });

  test("a 0% readiness score inverts to maximum risk", () => {
    const normalizer = new ScoreNormalizer(identityWeighting);
    const result = normalizer.normalize(readinessResult("DeploymentCompatibility", 0));
    assert.equal(result.normalizedRisk, 100);
  });

  test("scores are clamped to [0, 100] before inversion", () => {
    const normalizer = new ScoreNormalizer(identityWeighting);
    const overShoot = normalizer.normalize(readinessResult("DeploymentCompatibility", 140));
    assert.equal(overShoot.normalizedRisk, 0);

    const negative = normalizer.normalize(riskResult("PromptSecurity", -10));
    assert.equal(negative.normalizedRisk, 0);
  });

  test("weightedRisk applies the injected weight and is clamped to 100", () => {
    const heavyWeighting: ILayerWeighting = { weightFor: () => 1.2 };
    const normalizer = new ScoreNormalizer(heavyWeighting);
    const result = normalizer.normalize(riskResult("CodeSecurity", 95));
    assert.equal(result.weightedRisk, 100); // 95 * 1.2 = 114, clamped
  });
});
