"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const LayerSecretScanner_1 = require("../LayerSecretScanner");
const ImageSecurityTypes_1 = require("../types/ImageSecurityTypes");
(0, node_test_1.describe)("LayerSecretScanner", () => {
    const scanner = new LayerSecretScanner_1.LayerSecretScanner();
    (0, node_test_1.it)("flags an ARG with a secret-looking name and inline value", () => {
        const violations = scanner.scan({ content: "ARG API_KEY=sk-abcdef1234567890\n" });
        strict_1.default.equal(violations.length, 1);
        strict_1.default.equal(violations[0].category, ImageSecurityTypes_1.ImageViolationCategory.SECRET_IN_LAYER);
        strict_1.default.equal(violations[0].cleanable, false);
    });
    (0, node_test_1.it)("flags an ENV with a secret-looking name even without an inline value", () => {
        const violations = scanner.scan({ content: "ENV DATABASE_PASSWORD\n" });
        strict_1.default.equal(violations.length, 1);
    });
    (0, node_test_1.it)("does not flag a non-secret ARG/ENV", () => {
        const violations = scanner.scan({ content: "ARG NODE_ENV=production\nENV PORT=3000\n" });
        strict_1.default.equal(violations.length, 0);
    });
    (0, node_test_1.it)("flags COPY of an .env file into the image", () => {
        const violations = scanner.scan({ content: "COPY .env .env\n" });
        strict_1.default.ok(violations.some((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.SECRET_IN_LAYER));
    });
    (0, node_test_1.it)("never reports a violation as cleanable — secrets always force BLOCKED", () => {
        const violations = scanner.scan({
            content: "ARG API_KEY=secret\nENV SESSION_TOKEN=abc\nCOPY .env.production .env.production\n",
        });
        strict_1.default.equal(violations.length, 3);
        strict_1.default.ok(violations.every((v) => v.cleanable === false));
    });
});
