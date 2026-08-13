"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const SecurityHeadersScanner_1 = require("../SecurityHeadersScanner");
const projectContext = { projectId: "p1", projectType: "vitrine", sensitivity: "MEDIUM" };
(0, node_test_1.default)("SecurityHeadersScanner: flags a server with no header mechanism", () => {
    const scanner = new SecurityHeadersScanner_1.SecurityHeadersScanner();
    const files = [
        { path: "src/server.ts", content: `const app = fastify();\napp.listen({ port: 3000 });` },
    ];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 1);
    strict_1.default.equal(violations[0].category, "MISSING_SECURITY_HEADER");
    strict_1.default.equal(violations[0].autoFixed, true);
});
(0, node_test_1.default)("SecurityHeadersScanner: passes when @fastify/helmet is present", () => {
    const scanner = new SecurityHeadersScanner_1.SecurityHeadersScanner();
    const files = [
        {
            path: "src/server.ts",
            content: `import helmet from "@fastify/helmet";\nconst app = fastify();\napp.register(helmet);`,
        },
    ];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 0);
});
(0, node_test_1.default)("SecurityHeadersScanner: clean() injects an onSend hook right after instantiation", () => {
    const scanner = new SecurityHeadersScanner_1.SecurityHeadersScanner();
    const files = [
        { path: "src/server.ts", content: `const app = fastify();\napp.listen({ port: 3000 });` },
    ];
    const cleaned = scanner.clean(files);
    const content = cleaned[0].content;
    strict_1.default.match(content, /app\.addHook\("onSend"/);
    strict_1.default.match(content, /X-Content-Type-Options/);
    strict_1.default.match(content, /X-Frame-Options/);
    strict_1.default.match(content, /Strict-Transport-Security/);
    strict_1.default.match(content, /Content-Security-Policy/);
    // The original listen() call must survive untouched.
    strict_1.default.match(content, /app\.listen\(\{ port: 3000 \}\);/);
});
(0, node_test_1.default)("SecurityHeadersScanner: re-scanning cleaned output reports no violation", () => {
    const scanner = new SecurityHeadersScanner_1.SecurityHeadersScanner();
    const files = [
        { path: "src/server.ts", content: `const app = fastify();\napp.listen({ port: 3000 });` },
    ];
    const cleaned = scanner.clean(files);
    const violations = scanner.scan({ files: cleaned, projectContext });
    strict_1.default.equal(violations.length, 0);
});
(0, node_test_1.default)("SecurityHeadersScanner: ignores a project with no Fastify entry point", () => {
    const scanner = new SecurityHeadersScanner_1.SecurityHeadersScanner();
    const files = [{ path: "src/utils.ts", content: "export const noop = () => {};" }];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 0);
});
