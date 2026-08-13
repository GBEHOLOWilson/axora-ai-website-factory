"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const ErrorLeakageScanner_1 = require("../ErrorLeakageScanner");
const projectContext = { projectId: "p1", projectType: "vitrine", sensitivity: "MEDIUM" };
(0, node_test_1.default)("ErrorLeakageScanner: flags a raw stack trace sent to the client", () => {
    const scanner = new ErrorLeakageScanner_1.ErrorLeakageScanner();
    const files = [
        {
            path: "src/routes.ts",
            content: `app.setErrorHandler((err, req, reply) => {\n  reply.send(err.stack);\n});`,
        },
    ];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 1);
    strict_1.default.equal(violations[0].severity, "HIGH");
    strict_1.default.equal(violations[0].autoFixed, true);
});
(0, node_test_1.default)("ErrorLeakageScanner: flags a raw error object sent to the client", () => {
    const scanner = new ErrorLeakageScanner_1.ErrorLeakageScanner();
    const files = [
        {
            path: "src/routes.ts",
            content: `try {\n  doWork();\n} catch (err) {\n  reply.send(err);\n}`,
        },
    ];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 1);
});
(0, node_test_1.default)("ErrorLeakageScanner: passes a generic error response", () => {
    const scanner = new ErrorLeakageScanner_1.ErrorLeakageScanner();
    const files = [
        {
            path: "src/routes.ts",
            content: `catch (err) {\n  console.error(err);\n  reply.send({ error: "Internal Server Error" });\n}`,
        },
    ];
    const violations = scanner.scan({ files, projectContext });
    strict_1.default.equal(violations.length, 0);
});
(0, node_test_1.default)("ErrorLeakageScanner: clean() rewrites every leaking pattern to a generic message", () => {
    const scanner = new ErrorLeakageScanner_1.ErrorLeakageScanner();
    const files = [
        {
            path: "src/routes.ts",
            content: `reply.send(err.stack);\nreply.send(error);`,
        },
    ];
    const cleaned = scanner.clean(files);
    strict_1.default.doesNotMatch(cleaned[0].content, /\.stack/);
    strict_1.default.equal((cleaned[0].content.match(/Internal Server Error/g) ?? []).length, 2);
});
(0, node_test_1.default)("ErrorLeakageScanner: cleaned output re-scans clean", () => {
    const scanner = new ErrorLeakageScanner_1.ErrorLeakageScanner();
    const files = [{ path: "src/routes.ts", content: `reply.send(err.stack);` }];
    const cleaned = scanner.clean(files);
    const violations = scanner.scan({ files: cleaned, projectContext });
    strict_1.default.equal(violations.length, 0);
});
