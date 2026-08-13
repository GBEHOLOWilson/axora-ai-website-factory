"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const PayloadLimitScanner_1 = require("../PayloadLimitScanner");
const projectContext = { projectId: "p1", projectType: "vitrine", sensitivity: "MEDIUM" };
(0, node_test_1.default)("PayloadLimitScanner: flags fastify() with no arguments", () => {
    const scanner = new PayloadLimitScanner_1.PayloadLimitScanner();
    const files = [{ path: "src/server.ts", content: `const app = fastify();` }];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 1);
    strict_1.default.equal(violations[0].autoFixed, true);
});
(0, node_test_1.default)("PayloadLimitScanner: flags fastify({...}) missing bodyLimit among other options", () => {
    const scanner = new PayloadLimitScanner_1.PayloadLimitScanner();
    const files = [{ path: "src/server.ts", content: `const app = fastify({ logger: true });` }];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 1);
});
(0, node_test_1.default)("PayloadLimitScanner: passes when bodyLimit is already explicit", () => {
    const scanner = new PayloadLimitScanner_1.PayloadLimitScanner();
    const files = [
        { path: "src/server.ts", content: `const app = fastify({ logger: true, bodyLimit: 2000000 });` },
    ];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 0);
});
(0, node_test_1.default)("PayloadLimitScanner: clean() injects bodyLimit into an empty call", () => {
    const scanner = new PayloadLimitScanner_1.PayloadLimitScanner();
    const files = [{ path: "src/server.ts", content: `const app = fastify();` }];
    const cleaned = scanner.clean(files);
    strict_1.default.match(cleaned[0].content, /fastify\(\{\s*bodyLimit:\s*1048576\s*\}\)/);
});
(0, node_test_1.default)("PayloadLimitScanner: clean() preserves existing options while adding bodyLimit", () => {
    const scanner = new PayloadLimitScanner_1.PayloadLimitScanner();
    const files = [{ path: "src/server.ts", content: `const app = fastify({ logger: true });` }];
    const cleaned = scanner.clean(files);
    strict_1.default.match(cleaned[0].content, /bodyLimit:\s*1048576/);
    strict_1.default.match(cleaned[0].content, /logger:\s*true/);
    const rescanned = scanner.scan({ files: cleaned, projectContext });
    strict_1.default.equal(rescanned.length, 0);
});
