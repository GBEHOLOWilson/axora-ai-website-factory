"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const ScoreNormalizer_js_1 = require("../ScoreNormalizer.js");
const identityWeighting = { weightFor: () => 1.0 };
function riskResult(layer, score, overrides = {}) {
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
function readinessResult(layer, score, overrides = {}) {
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
(0, node_test_1.describe)("ScoreNormalizer", () => {
    (0, node_test_1.test)("RISK layers pass through unchanged", () => {
        const normalizer = new ScoreNormalizer_js_1.ScoreNormalizer(identityWeighting);
        const result = normalizer.normalize(riskResult("PromptSecurity", 40));
        strict_1.default.equal(result.normalizedRisk, 40);
    });
    (0, node_test_1.test)("READINESS layers are inverted: high readiness = low risk", () => {
        const normalizer = new ScoreNormalizer_js_1.ScoreNormalizer(identityWeighting);
        const result = normalizer.normalize(readinessResult("DeploymentCompatibility", 96));
        strict_1.default.equal(result.normalizedRisk, 4);
    });
    (0, node_test_1.test)("a 0% readiness score inverts to maximum risk", () => {
        const normalizer = new ScoreNormalizer_js_1.ScoreNormalizer(identityWeighting);
        const result = normalizer.normalize(readinessResult("DeploymentCompatibility", 0));
        strict_1.default.equal(result.normalizedRisk, 100);
    });
    (0, node_test_1.test)("scores are clamped to [0, 100] before inversion", () => {
        const normalizer = new ScoreNormalizer_js_1.ScoreNormalizer(identityWeighting);
        const overShoot = normalizer.normalize(readinessResult("DeploymentCompatibility", 140));
        strict_1.default.equal(overShoot.normalizedRisk, 0);
        const negative = normalizer.normalize(riskResult("PromptSecurity", -10));
        strict_1.default.equal(negative.normalizedRisk, 0);
    });
    (0, node_test_1.test)("weightedRisk applies the injected weight and is clamped to 100", () => {
        const heavyWeighting = { weightFor: () => 1.2 };
        const normalizer = new ScoreNormalizer_js_1.ScoreNormalizer(heavyWeighting);
        const result = normalizer.normalize(riskResult("CodeSecurity", 95));
        strict_1.default.equal(result.weightedRisk, 100); // 95 * 1.2 = 114, clamped
    });
});
