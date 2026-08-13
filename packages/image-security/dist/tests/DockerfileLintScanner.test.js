"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const DockerfileLintScanner_1 = require("../DockerfileLintScanner");
const ImageSecurityTypes_1 = require("../types/ImageSecurityTypes");
(0, node_test_1.describe)("DockerfileLintScanner", () => {
    const scanner = new DockerfileLintScanner_1.DockerfileLintScanner();
    (0, node_test_1.it)("flags a missing USER instruction", () => {
        const violations = scanner.scan({ content: "FROM node:20-alpine\nCMD [\"node\", \"server.js\"]\n" });
        strict_1.default.ok(violations.some((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.ROOT_USER));
    });
    (0, node_test_1.it)("does not flag ROOT_USER when USER is declared", () => {
        const violations = scanner.scan({
            content: "FROM node:20-alpine\nUSER node\nCMD [\"node\", \"server.js\"]\n",
        });
        strict_1.default.ok(!violations.some((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.ROOT_USER));
    });
    (0, node_test_1.it)("flags a missing multi-stage build only when build tooling is present", () => {
        const withBuild = scanner.scan({
            content: "FROM node:20-alpine\nRUN npm run build\nUSER node\nCMD [\"node\", \"dist/index.js\"]\n",
        });
        strict_1.default.ok(withBuild.some((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.MISSING_MULTISTAGE_BUILD));
        const withoutBuild = scanner.scan({
            content: "FROM node:20-alpine\nUSER node\nCMD [\"node\", \"server.js\"]\n",
        });
        strict_1.default.ok(!withoutBuild.some((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.MISSING_MULTISTAGE_BUILD));
    });
    (0, node_test_1.it)("does not flag multi-stage builds even with build tooling", () => {
        const content = [
            "FROM node:20-alpine AS builder",
            "RUN npm run build",
            "FROM node:20-alpine",
            "COPY --from=builder /app/dist ./dist",
            "USER node",
            "CMD [\"node\", \"dist/index.js\"]",
            "",
        ].join("\n");
        const violations = scanner.scan({ content });
        strict_1.default.ok(!violations.some((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.MISSING_MULTISTAGE_BUILD));
    });
    (0, node_test_1.it)("flags a missing HEALTHCHECK", () => {
        const violations = scanner.scan({ content: "FROM node:20-alpine\nUSER node\n" });
        strict_1.default.ok(violations.some((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.MISSING_HEALTHCHECK));
    });
    (0, node_test_1.it)("flags ADD used for a local file as cleanable, ADD for a remote URL as not cleanable", () => {
        const violations = scanner.scan({
            content: "FROM node:20-alpine\nADD ./app.tar.gz /app\nADD https://example.com/file.sh /tmp/file.sh\n",
        });
        const addViolations = violations.filter((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.ADD_INSTEAD_OF_COPY);
        strict_1.default.equal(addViolations.length, 2);
    });
    (0, node_test_1.it)("sanitize() appends USER node before the final CMD", () => {
        const dockerfile = { content: "FROM node:20-alpine\nCMD [\"node\", \"server.js\"]\n" };
        const violations = scanner.scan(dockerfile);
        const cleaned = scanner.sanitize(dockerfile, violations);
        const lines = cleaned.content.split("\n");
        const userIndex = lines.findIndex((l) => l.trim() === "USER node");
        const cmdIndex = lines.findIndex((l) => l.trim().startsWith("CMD"));
        strict_1.default.ok(userIndex !== -1 && cmdIndex !== -1 && userIndex < cmdIndex);
    });
    (0, node_test_1.it)("sanitize() rewrites a local ADD to COPY without touching a remote ADD", () => {
        const dockerfile = {
            content: "FROM node:20-alpine\nADD ./config.json /app/config.json\nADD https://example.com/x.sh /tmp/x.sh\nUSER node\n",
        };
        const violations = scanner.scan(dockerfile);
        const cleaned = scanner.sanitize(dockerfile, violations);
        strict_1.default.match(cleaned.content, /^COPY \.\/config\.json/m);
        strict_1.default.match(cleaned.content, /^ADD https:\/\/example\.com\/x\.sh/m);
    });
});
