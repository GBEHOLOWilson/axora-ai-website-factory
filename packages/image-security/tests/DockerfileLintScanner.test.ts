import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { DockerfileLintScanner } from "../DockerfileLintScanner";
import { ImageViolationCategory } from "../types/ImageSecurityTypes";

describe("DockerfileLintScanner", () => {
  const scanner = new DockerfileLintScanner();

  it("flags a missing USER instruction", () => {
    const violations = scanner.scan({ content: "FROM node:20-alpine\nCMD [\"node\", \"server.js\"]\n" });
    assert.ok(violations.some((v) => v.category === ImageViolationCategory.ROOT_USER));
  });

  it("does not flag ROOT_USER when USER is declared", () => {
    const violations = scanner.scan({
      content: "FROM node:20-alpine\nUSER node\nCMD [\"node\", \"server.js\"]\n",
    });
    assert.ok(!violations.some((v) => v.category === ImageViolationCategory.ROOT_USER));
  });

  it("flags a missing multi-stage build only when build tooling is present", () => {
    const withBuild = scanner.scan({
      content: "FROM node:20-alpine\nRUN npm run build\nUSER node\nCMD [\"node\", \"dist/index.js\"]\n",
    });
    assert.ok(withBuild.some((v) => v.category === ImageViolationCategory.MISSING_MULTISTAGE_BUILD));

    const withoutBuild = scanner.scan({
      content: "FROM node:20-alpine\nUSER node\nCMD [\"node\", \"server.js\"]\n",
    });
    assert.ok(!withoutBuild.some((v) => v.category === ImageViolationCategory.MISSING_MULTISTAGE_BUILD));
  });

  it("does not flag multi-stage builds even with build tooling", () => {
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
    assert.ok(!violations.some((v) => v.category === ImageViolationCategory.MISSING_MULTISTAGE_BUILD));
  });

  it("flags a missing HEALTHCHECK", () => {
    const violations = scanner.scan({ content: "FROM node:20-alpine\nUSER node\n" });
    assert.ok(violations.some((v) => v.category === ImageViolationCategory.MISSING_HEALTHCHECK));
  });

  it("flags ADD used for a local file as cleanable, ADD for a remote URL as not cleanable", () => {
    const violations = scanner.scan({
      content: "FROM node:20-alpine\nADD ./app.tar.gz /app\nADD https://example.com/file.sh /tmp/file.sh\n",
    });
    const addViolations = violations.filter((v) => v.category === ImageViolationCategory.ADD_INSTEAD_OF_COPY);
    assert.equal(addViolations.length, 2);
  });

  it("sanitize() appends USER node before the final CMD", () => {
    const dockerfile = { content: "FROM node:20-alpine\nCMD [\"node\", \"server.js\"]\n" };
    const violations = scanner.scan(dockerfile);
    const cleaned = scanner.sanitize(dockerfile, violations);
    const lines = cleaned.content.split("\n");
    const userIndex = lines.findIndex((l) => l.trim() === "USER node");
    const cmdIndex = lines.findIndex((l) => l.trim().startsWith("CMD"));
    assert.ok(userIndex !== -1 && cmdIndex !== -1 && userIndex < cmdIndex);
  });

  it("sanitize() rewrites a local ADD to COPY without touching a remote ADD", () => {
    const dockerfile = {
      content: "FROM node:20-alpine\nADD ./config.json /app/config.json\nADD https://example.com/x.sh /tmp/x.sh\nUSER node\n",
    };
    const violations = scanner.scan(dockerfile);
    const cleaned = scanner.sanitize(dockerfile, violations);
    assert.match(cleaned.content, /^COPY \.\/config\.json/m);
    assert.match(cleaned.content, /^ADD https:\/\/example\.com\/x\.sh/m);
  });
});
