"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const BaseImageScanner_1 = require("../BaseImageScanner");
const ImageSecurityTypes_1 = require("../types/ImageSecurityTypes");
(0, node_test_1.describe)("BaseImageScanner", () => {
    const scanner = new BaseImageScanner_1.BaseImageScanner();
    (0, node_test_1.it)("flags an unpinned base image (no tag)", () => {
        const violations = scanner.scan({ content: "FROM node\nCMD [\"node\", \"index.js\"]\n" });
        strict_1.default.ok(violations.some((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.UNPINNED_BASE_IMAGE));
    });
    (0, node_test_1.it)("flags the 'latest' tag as unpinned", () => {
        const violations = scanner.scan({ content: "FROM node:latest\n" });
        strict_1.default.ok(violations.some((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.UNPINNED_BASE_IMAGE));
    });
    (0, node_test_1.it)("does not flag a properly pinned official image", () => {
        const violations = scanner.scan({ content: "FROM node:20.11.1-alpine3.19\n" });
        strict_1.default.equal(violations.length, 0);
    });
    (0, node_test_1.it)("flags an unofficial / unrecognised base image", () => {
        const violations = scanner.scan({ content: "FROM someguy/custom-node:1.0.0\n" });
        strict_1.default.ok(violations.some((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.UNOFFICIAL_BASE_IMAGE));
        const unofficial = violations.find((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.UNOFFICIAL_BASE_IMAGE);
        strict_1.default.equal(unofficial?.cleanable, false);
    });
    (0, node_test_1.it)("skips FROM lines that reference a previous build stage alias", () => {
        const content = "FROM node:20.11.1-alpine3.19 AS builder\nFROM builder\nCMD [\"node\", \"index.js\"]\n";
        const violations = scanner.scan({ content });
        // "FROM builder" must not be evaluated as a registry image.
        strict_1.default.equal(violations.length, 0);
    });
    (0, node_test_1.it)("sanitize() pins a known unpinned base image", () => {
        const dockerfile = { content: "FROM node\nCMD [\"node\", \"index.js\"]\n" };
        const violations = scanner.scan(dockerfile);
        const cleaned = scanner.sanitize(dockerfile, violations);
        strict_1.default.match(cleaned.content, /FROM node:20\.11\.1-alpine3\.19/);
    });
});
