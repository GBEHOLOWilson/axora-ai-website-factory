"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const AssessmentTimelineBuilder_js_1 = require("../AssessmentTimelineBuilder.js");
(0, node_test_1.describe)("AssessmentTimelineBuilder", () => {
    (0, node_test_1.test)("a layer with zero violations is summarized cleanly", () => {
        const builder = new AssessmentTimelineBuilder_js_1.AssessmentTimelineBuilder();
        const raw = [
            { layer: "PromptSecurity", status: "PASS", scoreKind: "RISK", score: 0, violations: [], recommendations: [], executionTime: "1ms" },
        ];
        const [entry] = builder.build(raw);
        strict_1.default.equal(entry.violationsFound, 0);
        strict_1.default.match(entry.summary, /aucune violation/);
    });
    (0, node_test_1.test)("found/autoFixed/remaining are computed correctly from the fixed flag", () => {
        const builder = new AssessmentTimelineBuilder_js_1.AssessmentTimelineBuilder();
        const raw = [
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
        strict_1.default.equal(entry.violationsFound, 3);
        strict_1.default.equal(entry.violationsAutoFixed, 2);
        strict_1.default.equal(entry.violationsRemaining, 1);
        strict_1.default.match(entry.summary, /3 violation/);
        strict_1.default.match(entry.summary, /2 corrigée/);
        strict_1.default.match(entry.summary, /1 encore en attente/);
    });
    (0, node_test_1.test)("preserves the input order of layers (pipeline order)", () => {
        const builder = new AssessmentTimelineBuilder_js_1.AssessmentTimelineBuilder();
        const raw = [
            { layer: "RuntimeSecurity", status: "PASS", scoreKind: "RISK", score: 0, violations: [], recommendations: [], executionTime: "1ms" },
            { layer: "PromptSecurity", status: "PASS", scoreKind: "RISK", score: 0, violations: [], recommendations: [], executionTime: "1ms" },
        ];
        const timeline = builder.build(raw);
        strict_1.default.equal(timeline[0].layer, "RuntimeSecurity");
        strict_1.default.equal(timeline[1].layer, "PromptSecurity");
    });
});
