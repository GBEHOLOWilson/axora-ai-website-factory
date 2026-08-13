"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const ProcessResilienceScanner_1 = require("../ProcessResilienceScanner");
const projectContext = { projectId: "p1", projectType: "vitrine", sensitivity: "MEDIUM" };
(0, node_test_1.default)("ProcessResilienceScanner: flags a server missing both handlers", () => {
    const scanner = new ProcessResilienceScanner_1.ProcessResilienceScanner();
    const files = [{ path: "src/server.ts", content: `const app = fastify();\napp.listen();` }];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 1);
    strict_1.default.match(violations[0].detail, /uncaughtException/);
    strict_1.default.match(violations[0].detail, /unhandledRejection/);
});
(0, node_test_1.default)("ProcessResilienceScanner: passes when both handlers already exist", () => {
    const scanner = new ProcessResilienceScanner_1.ProcessResilienceScanner();
    const files = [
        {
            path: "src/server.ts",
            content: `const app = fastify();\n` +
                `process.on("uncaughtException", (e) => console.error(e));\n` +
                `process.on("unhandledRejection", (r) => console.error(r));`,
        },
    ];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 0);
});
(0, node_test_1.default)("ProcessResilienceScanner: clean() appends only the missing handler", () => {
    const scanner = new ProcessResilienceScanner_1.ProcessResilienceScanner();
    const files = [
        {
            path: "src/server.ts",
            content: `const app = fastify();\nprocess.on("uncaughtException", (e) => console.error(e));`,
        },
    ];
    const cleaned = scanner.clean(files);
    strict_1.default.equal((cleaned[0].content.match(/uncaughtException/g) ?? []).length, 1);
    strict_1.default.match(cleaned[0].content, /unhandledRejection/);
    const rescanned = scanner.scan({ files: cleaned, projectContext });
    strict_1.default.equal(rescanned.length, 0);
});
(0, node_test_1.default)("ProcessResilienceScanner: ignores a project with no Fastify entry point", () => {
    const scanner = new ProcessResilienceScanner_1.ProcessResilienceScanner();
    const files = [{ path: "src/utils.ts", content: "export const noop = () => {};" }];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 0);
});
