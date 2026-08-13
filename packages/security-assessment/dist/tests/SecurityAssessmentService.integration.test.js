"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../index.js");
function baseLayer(overrides) {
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
(0, node_test_1.describe)("SecurityAssessmentService — end to end", () => {
    (0, node_test_1.test)("all seven layers clean → GO, zero violations, low risk", () => {
        const service = (0, index_js_1.createSecurityAssessmentService)();
        const layers = [
            baseLayer({ layer: "PromptSecurity" }),
            baseLayer({ layer: "AIOutputValidation" }),
            baseLayer({ layer: "CodeSecurity" }),
            baseLayer({ layer: "BuildSecurity" }),
            baseLayer({ layer: "ImageSecurity" }),
            baseLayer({ layer: "DeploymentCompatibility", scoreKind: "READINESS", score: 100 }),
            baseLayer({ layer: "RuntimeSecurity" }),
        ];
        const input = { layerResults: layers, context };
        const result = service.assess(input);
        strict_1.default.equal(result.verdict, "GO");
        strict_1.default.equal(result.totalViolations, 0);
        strict_1.default.equal(result.blockingLayers.length, 0);
        strict_1.default.ok(result.globalRiskScore < 10);
    });
    (0, node_test_1.test)("realistic mixed run: 96% Wayhost readiness contributes only ~4 risk points, not 96", () => {
        const service = (0, index_js_1.createSecurityAssessmentService)();
        const layers = [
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
        const input = { layerResults: layers, context };
        const result = service.assess(input);
        const deploymentSummary = result.layerResults.find((l) => l.layer === "DeploymentCompatibility");
        strict_1.default.ok(deploymentSummary);
        strict_1.default.equal(deploymentSummary.score, 96);
        strict_1.default.equal(deploymentSummary.normalizedRisk, 4);
        // No BLOCKED layer, but the rate-limiting item was never fixed → warnings, not GO.
        strict_1.default.equal(result.verdict, "GO_WITH_WARNINGS");
        strict_1.default.equal(result.totalViolations, 2);
        strict_1.default.equal(result.autoFixedCount, 1);
        strict_1.default.equal(result.remainingCount, 1);
        // The dominant contribution must come from CodeSecurity's risk, not from the
        // (already-low, post-inversion) DeploymentCompatibility contribution.
        strict_1.default.ok(result.globalRiskScore < 30);
    });
    (0, node_test_1.test)("one BLOCKED layer anywhere → NO_GO, named explicitly, regardless of other layers", () => {
        const service = (0, index_js_1.createSecurityAssessmentService)();
        const layers = [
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
        const input = { layerResults: layers, context };
        const result = service.assess(input);
        strict_1.default.equal(result.verdict, "NO_GO");
        strict_1.default.deepEqual(result.blockingLayers, ["BuildSecurity"]);
        strict_1.default.match(result.reportMarkdown, /NO_GO/);
        strict_1.default.match(result.reportMarkdown, /BuildSecurity/);
    });
    (0, node_test_1.test)("Markdown report contains the key figures for the pitch appendix", () => {
        const service = (0, index_js_1.createSecurityAssessmentService)();
        const layers = [
            baseLayer({ layer: "PromptSecurity" }),
            baseLayer({ layer: "AIOutputValidation" }),
            baseLayer({ layer: "CodeSecurity" }),
            baseLayer({ layer: "BuildSecurity" }),
            baseLayer({ layer: "ImageSecurity" }),
            baseLayer({ layer: "DeploymentCompatibility", scoreKind: "READINESS", score: 90 }),
            baseLayer({ layer: "RuntimeSecurity" }),
        ];
        const result = service.assess({ layerResults: layers, context });
        strict_1.default.match(result.reportMarkdown, /# Security Assessment Report/);
        strict_1.default.match(result.reportMarkdown, /Verdict : GO/);
        strict_1.default.match(result.reportMarkdown, /Score de risque global/);
        strict_1.default.match(result.reportMarkdown, /Chronologie par couche/);
    });
    (0, node_test_1.test)("empty layer input does not throw and resolves to GO with zero risk", () => {
        const service = (0, index_js_1.createSecurityAssessmentService)();
        const result = service.assess({ layerResults: [], context });
        strict_1.default.equal(result.verdict, "GO");
        strict_1.default.equal(result.globalRiskScore, 0);
        strict_1.default.equal(result.timeline.length, 0);
    });
    (0, node_test_1.test)("executionTimeMs is recorded and non-negative", () => {
        const service = (0, index_js_1.createSecurityAssessmentService)();
        const result = service.assess({ layerResults: [baseLayer({ layer: "PromptSecurity" })], context });
        strict_1.default.ok(result.executionTimeMs >= 0);
    });
});
