"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const VerdictEngine_js_1 = require("../VerdictEngine.js");
const ScoreNormalizer_js_1 = require("../ScoreNormalizer.js");
const identityWeighting = { weightFor: () => 1.0 };
const normalizer = new ScoreNormalizer_js_1.ScoreNormalizer(identityWeighting);
function result(layer, status, violations = []) {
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
(0, node_test_1.describe)("VerdictEngine", () => {
    (0, node_test_1.test)("GO when every layer PASSes with no violations", () => {
        const engine = new VerdictEngine_js_1.VerdictEngine();
        const raw = [result("PromptSecurity", "PASS"), result("CodeSecurity", "PASS")];
        const { verdict, blockingLayers } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
        strict_1.default.equal(verdict, "GO");
        strict_1.default.deepEqual(blockingLayers, []);
    });
    (0, node_test_1.test)("GO_WITH_WARNINGS when CLEANED but a violation remains unfixed", () => {
        const engine = new VerdictEngine_js_1.VerdictEngine();
        const raw = [
            result("RuntimeSecurity", "CLEANED", [
                { category: "RATE_LIMITING", severity: "LOW", detail: "no rate limiter configured", autoFixable: false, fixed: false },
            ]),
        ];
        const { verdict } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
        strict_1.default.equal(verdict, "GO_WITH_WARNINGS");
    });
    (0, node_test_1.test)("GO when CLEANED and every violation was actually fixed", () => {
        const engine = new VerdictEngine_js_1.VerdictEngine();
        const raw = [
            result("CodeSecurity", "CLEANED", [
                { category: "COOKIE_CONFIG", severity: "MEDIUM", detail: "missing HttpOnly", autoFixable: true, fixed: true },
            ]),
        ];
        const { verdict } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
        strict_1.default.equal(verdict, "GO");
    });
    (0, node_test_1.test)("NO_GO when any layer is BLOCKED, and it is named in blockingLayers", () => {
        const engine = new VerdictEngine_js_1.VerdictEngine();
        const raw = [result("PromptSecurity", "PASS"), result("BuildSecurity", "BLOCKED")];
        const { verdict, blockingLayers } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
        strict_1.default.equal(verdict, "NO_GO");
        strict_1.default.deepEqual(blockingLayers, ["BuildSecurity"]);
    });
    (0, node_test_1.test)("an unresolved RETRY is treated as blocking, not waved through", () => {
        const engine = new VerdictEngine_js_1.VerdictEngine();
        const raw = [result("AIOutputValidation", "RETRY")];
        const { verdict, blockingLayers } = engine.decide({ normalized: normalizer.normalizeAll(raw), rawResults: raw });
        strict_1.default.equal(verdict, "NO_GO");
        strict_1.default.deepEqual(blockingLayers, ["AIOutputValidation"]);
    });
    (0, node_test_1.test)("high risk score alone (no BLOCKED status) never causes NO_GO", () => {
        const engine = new VerdictEngine_js_1.VerdictEngine();
        const raw = [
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
        strict_1.default.notEqual(verdict, "NO_GO");
    });
});
