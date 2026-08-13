"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const ExposedPortScanner_1 = require("../ExposedPortScanner");
const ImageSecurityTypes_1 = require("../types/ImageSecurityTypes");
(0, node_test_1.describe)("ExposedPortScanner", () => {
    const scanner = new ExposedPortScanner_1.ExposedPortScanner();
    (0, node_test_1.it)("flags a sensitive port (SSH) as cleanable", () => {
        const violations = scanner.scan({ content: "EXPOSE 22\n" });
        strict_1.default.equal(violations.length, 1);
        strict_1.default.equal(violations[0].cleanable, true);
    });
    (0, node_test_1.it)("does not flag standard web ports", () => {
        const violations = scanner.scan({ content: "EXPOSE 3000\nEXPOSE 443\n" });
        strict_1.default.equal(violations.length, 0);
    });
    (0, node_test_1.it)("flags an unrecognised port as non-cleanable, informational", () => {
        const violations = scanner.scan({ content: "EXPOSE 9999\n" });
        strict_1.default.equal(violations.length, 1);
        strict_1.default.equal(violations[0].cleanable, false);
    });
    (0, node_test_1.it)("handles multiple ports on a single EXPOSE line", () => {
        const violations = scanner.scan({ content: "EXPOSE 3000 5432 6379\n" });
        const categories = violations.map((v) => v.category);
        strict_1.default.equal(categories.length, 2); // 3000 is fine, 5432 and 6379 are sensitive
        strict_1.default.ok(categories.every((c) => c === ImageSecurityTypes_1.ImageViolationCategory.UNNECESSARY_EXPOSED_PORT));
    });
    (0, node_test_1.it)("sanitize() removes only the sensitive EXPOSE line, keeps the legitimate one", () => {
        const dockerfile = { content: "FROM node:20-alpine\nEXPOSE 3000\nEXPOSE 22\n" };
        const violations = scanner.scan(dockerfile);
        const cleaned = scanner.sanitize(dockerfile, violations);
        strict_1.default.match(cleaned.content, /EXPOSE 3000/);
        strict_1.default.doesNotMatch(cleaned.content, /EXPOSE 22/);
    });
});
