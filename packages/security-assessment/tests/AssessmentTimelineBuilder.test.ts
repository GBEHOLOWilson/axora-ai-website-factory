import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { AssessmentTimelineBuilder } from "../AssessmentTimelineBuilder.js";
import type { UpstreamLayerResult } from "../types/index.js";

describe("AssessmentTimelineBuilder", () => {
  test("a layer with zero violations is summarized cleanly", () => {
    const builder = new AssessmentTimelineBuilder();
    const raw: UpstreamLayerResult[] = [
      { layer: "PromptSecurity", status: "PASS", scoreKind: "RISK", score: 0, violations: [], recommendations: [], executionTime: "1ms" },
    ];
    const [entry] = builder.build(raw);
    assert.equal(entry!.violationsFound, 0);
    assert.match(entry!.summary, /aucune violation/);
  });

  test("found/autoFixed/remaining are computed correctly from the fixed flag", () => {
    const builder = new AssessmentTimelineBuilder();
    const raw: UpstreamLayerResult[] = [
      {
        layer: "CodeSecurity",
        status: "CLEANED",
        scoreKind: "RISK",
        score: 20,
        violations: [
          { category: "COOKIE_CONFIG", severity: "MEDIUM", detail: "missing HttpOnly", autoFixable: true, fixed: true },
          { category: "CORS_WILDCARD", severity: "HIGH", detail: "Access-Control-Allow-Origin: *", autoFixable: true, fixed: true },
          { category: "SQL_INJECTION", severity: "CRITICAL", detail: "string concatenation in query", autoFixable: false, fixed: false },
        ],
        recommendations: [],
        executionTime: "5ms",
      },
    ];
    const [entry] = builder.build(raw);
    assert.equal(entry!.violationsFound, 3);
    assert.equal(entry!.violationsAutoFixed, 2);
    assert.equal(entry!.violationsRemaining, 1);
    assert.match(entry!.summary, /3 violation/);
    assert.match(entry!.summary, /2 corrigée/);
    assert.match(entry!.summary, /1 encore en attente/);
  });

  test("preserves the input order of layers (pipeline order)", () => {
    const builder = new AssessmentTimelineBuilder();
    const raw: UpstreamLayerResult[] = [
      { layer: "RuntimeSecurity", status: "PASS", scoreKind: "RISK", score: 0, violations: [], recommendations: [], executionTime: "1ms" },
      { layer: "PromptSecurity", status: "PASS", scoreKind: "RISK", score: 0, violations: [], recommendations: [], executionTime: "1ms" },
    ];
    const timeline = builder.build(raw);
    assert.equal(timeline[0]!.layer, "RuntimeSecurity");
    assert.equal(timeline[1]!.layer, "PromptSecurity");
  });
});
