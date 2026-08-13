import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { BaseImageScanner } from "../BaseImageScanner";
import { ImageViolationCategory } from "../types/ImageSecurityTypes";

describe("BaseImageScanner", () => {
  const scanner = new BaseImageScanner();

  it("flags an unpinned base image (no tag)", () => {
    const violations = scanner.scan({ content: "FROM node\nCMD [\"node\", \"index.js\"]\n" });
    assert.ok(violations.some((v) => v.category === ImageViolationCategory.UNPINNED_BASE_IMAGE));
  });

  it("flags the 'latest' tag as unpinned", () => {
    const violations = scanner.scan({ content: "FROM node:latest\n" });
    assert.ok(violations.some((v) => v.category === ImageViolationCategory.UNPINNED_BASE_IMAGE));
  });

  it("does not flag a properly pinned official image", () => {
    const violations = scanner.scan({ content: "FROM node:20.11.1-alpine3.19\n" });
    assert.equal(violations.length, 0);
  });

  it("flags an unofficial / unrecognised base image", () => {
    const violations = scanner.scan({ content: "FROM someguy/custom-node:1.0.0\n" });
    assert.ok(violations.some((v) => v.category === ImageViolationCategory.UNOFFICIAL_BASE_IMAGE));
    const unofficial = violations.find((v) => v.category === ImageViolationCategory.UNOFFICIAL_BASE_IMAGE);
    assert.equal(unofficial?.cleanable, false);
  });

  it("skips FROM lines that reference a previous build stage alias", () => {
    const content = "FROM node:20.11.1-alpine3.19 AS builder\nFROM builder\nCMD [\"node\", \"index.js\"]\n";
    const violations = scanner.scan({ content });
    // "FROM builder" must not be evaluated as a registry image.
    assert.equal(violations.length, 0);
  });

  it("sanitize() pins a known unpinned base image", () => {
    const dockerfile = { content: "FROM node\nCMD [\"node\", \"index.js\"]\n" };
    const violations = scanner.scan(dockerfile);
    const cleaned = scanner.sanitize(dockerfile, violations);
    assert.match(cleaned.content, /FROM node:20\.11\.1-alpine3\.19/);
  });
});
