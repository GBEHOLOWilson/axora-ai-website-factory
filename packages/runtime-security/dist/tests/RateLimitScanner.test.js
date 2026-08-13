"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const RateLimitScanner_1 = require("../RateLimitScanner");
const projectContext = { projectId: "p1", projectType: "vitrine", sensitivity: "MEDIUM" };
function makeFiles(serverContent) {
    return [{ path: "src/server.ts", content: serverContent }];
}
(0, node_test_1.default)("RateLimitScanner: flags a Fastify server with no rate limiter", () => {
    const scanner = new RateLimitScanner_1.RateLimitScanner();
    const files = makeFiles(`const app = fastify();\napp.listen({ port: 3000 });`);
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 1);
    strict_1.default.equal(violations[0].category, "MISSING_RATE_LIMIT");
    strict_1.default.equal(violations[0].severity, "LOW");
    strict_1.default.equal(violations[0].autoFixed, false);
});
(0, node_test_1.default)("RateLimitScanner: passes when @fastify/rate-limit is registered", () => {
    const scanner = new RateLimitScanner_1.RateLimitScanner();
    const files = makeFiles(`import rateLimit from "@fastify/rate-limit";\nconst app = fastify();\napp.register(rateLimit);`);
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 0);
});
(0, node_test_1.default)("RateLimitScanner: ignores projects with no Fastify entry point at all", () => {
    const scanner = new RateLimitScanner_1.RateLimitScanner();
    const files = [{ path: "src/utils.ts", content: "export const add = (a: number, b: number) => a + b;" }];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 0);
});
(0, node_test_1.default)("RateLimitScanner: clean() never modifies files, by design", () => {
    const scanner = new RateLimitScanner_1.RateLimitScanner();
    const files = makeFiles(`const app = fastify();`);
    const cleaned = scanner.clean(files);
    strict_1.default.deepEqual(cleaned, files);
});
