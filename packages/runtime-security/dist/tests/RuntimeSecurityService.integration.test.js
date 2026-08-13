"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const RuntimeSecurityService_1 = require("../RuntimeSecurityService");
const RuntimeSecurityPolicy_1 = require("../RuntimeSecurityPolicy");
const RuntimeRiskScore_1 = require("../RuntimeRiskScore");
const RuntimeSecurityLogger_1 = require("../RuntimeSecurityLogger");
const RuntimeSecurityReport_1 = require("../RuntimeSecurityReport");
const RateLimitScanner_1 = require("../RateLimitScanner");
const SecurityHeadersScanner_1 = require("../SecurityHeadersScanner");
const ErrorLeakageScanner_1 = require("../ErrorLeakageScanner");
const PayloadLimitScanner_1 = require("../PayloadLimitScanner");
const ProcessResilienceScanner_1 = require("../ProcessResilienceScanner");
function buildService() {
    const policy = new RuntimeSecurityPolicy_1.RuntimeSecurityPolicy();
    return new RuntimeSecurityService_1.RuntimeSecurityService([
        new RateLimitScanner_1.RateLimitScanner(),
        new SecurityHeadersScanner_1.SecurityHeadersScanner(),
        new ErrorLeakageScanner_1.ErrorLeakageScanner(),
        new PayloadLimitScanner_1.PayloadLimitScanner(),
        new ProcessResilienceScanner_1.ProcessResilienceScanner(),
    ], policy, new RuntimeRiskScore_1.RuntimeRiskScore(policy), new RuntimeSecurityLogger_1.RuntimeSecurityLogger(), new RuntimeSecurityReport_1.RuntimeSecurityReportBuilder());
}
function input(files, sensitivity = "MEDIUM") {
    return {
        files,
        projectContext: { projectId: "hackathon-demo", projectType: "vitrine", sensitivity },
    };
}
(0, node_test_1.default)("RuntimeSecurityService: PASS when nothing is wrong", () => {
    const service = buildService();
    const files = [
        {
            path: "src/server.ts",
            content: `import helmet from "@fastify/helmet";\n` +
                `import rateLimit from "@fastify/rate-limit";\n` +
                `const app = fastify({ bodyLimit: 1048576 });\n` +
                `app.register(helmet);\n` +
                `app.register(rateLimit);\n` +
                `process.on("uncaughtException", (e) => console.error(e));\n` +
                `process.on("unhandledRejection", (r) => console.error(r));\n` +
                `app.setErrorHandler((err, req, reply) => {\n  reply.send({ error: "Internal Server Error" });\n});`,
        },
    ];
    const result = service.run(input(files));
    strict_1.default.equal(result.status, "PASS");
    strict_1.default.equal(result.riskScore, 0);
    strict_1.default.equal(result.violations.length, 0);
});
(0, node_test_1.default)("RuntimeSecurityService: CLEANED when every finding is auto-fixable, even with a high aggregated score", () => {
    const service = buildService();
    // Deliberately combines several MEDIUM/HIGH findings whose summed
    // severity weight would look BLOCKED-worthy if the service naively
    // gated on the pre-cleanup score — this is the exact class of bug
    // found and fixed in Layer 5 (Image Security) and re-verified in
    // Layer 6: the service must attempt cleanup before ever deciding to
    // block.
    const files = [
        {
            path: "src/server.ts",
            content: `const app = fastify();\n` + // missing headers (MEDIUM) + missing bodyLimit (MEDIUM) + missing process handlers (HIGH)
                `app.setErrorHandler((err, req, reply) => {\n  reply.send(err.stack);\n});`, // error leakage (HIGH)
        },
    ];
    const result = service.run(input(files));
    strict_1.default.equal(result.status, "CLEANED");
    strict_1.default.ok(result.violations.length >= 3, "expected multiple auto-fixed findings to remain listed for transparency");
    strict_1.default.ok(result.violations.every((v) => v.autoFixed || v.category === "MISSING_RATE_LIMIT"), "every remaining violation must either be auto-fixed or the LOW, non-blocking rate-limit recommendation");
    // The cleaned output must actually contain the fixes.
    const cleanedContent = result.sanitizedFiles[0].content;
    strict_1.default.match(cleanedContent, /bodyLimit:\s*1048576/);
    strict_1.default.match(cleanedContent, /X-Frame-Options/);
    strict_1.default.match(cleanedContent, /uncaughtException/);
    strict_1.default.doesNotMatch(cleanedContent, /err\.stack/);
});
(0, node_test_1.default)("RuntimeSecurityService: rate limiting alone never blocks or prevents PASS-adjacent cleanup", () => {
    const service = buildService();
    const files = [
        {
            path: "src/server.ts",
            content: `import helmet from "@fastify/helmet";\n` +
                `const app = fastify({ bodyLimit: 1048576 });\n` +
                `app.register(helmet);\n` +
                `process.on("uncaughtException", (e) => console.error(e));\n` +
                `process.on("unhandledRejection", (r) => console.error(r));\n` +
                `app.setErrorHandler((err, req, reply) => {\n  reply.send({ error: "Internal Server Error" });\n});`,
        },
    ];
    const result = service.run(input(files));
    strict_1.default.equal(result.status, "CLEANED");
    strict_1.default.equal(result.violations.length, 1);
    strict_1.default.equal(result.violations[0].category, "MISSING_RATE_LIMIT");
});
(0, node_test_1.default)("RuntimeSecurityService: logs exactly one entry per run", () => {
    const policy = new RuntimeSecurityPolicy_1.RuntimeSecurityPolicy();
    const logger = new RuntimeSecurityLogger_1.RuntimeSecurityLogger();
    const service = new RuntimeSecurityService_1.RuntimeSecurityService([new RateLimitScanner_1.RateLimitScanner()], policy, new RuntimeRiskScore_1.RuntimeRiskScore(policy), logger, new RuntimeSecurityReport_1.RuntimeSecurityReportBuilder());
    service.run(input([{ path: "src/server.ts", content: `const app = fastify();` }]));
    strict_1.default.equal(logger.getEntries().length, 1);
    strict_1.default.equal(logger.getEntries()[0].projectId, "hackathon-demo");
});
(0, node_test_1.default)("RuntimeSecurityService: executionTimeMs is always reported and non-negative", () => {
    const service = buildService();
    const result = service.run(input([{ path: "src/utils.ts", content: "export const noop = () => {};" }]));
    strict_1.default.equal(result.status, "PASS");
    strict_1.default.ok(result.executionTimeMs >= 0);
});
