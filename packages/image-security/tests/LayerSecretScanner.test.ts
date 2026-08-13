import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { LayerSecretScanner } from "../LayerSecretScanner";
import { ImageViolationCategory } from "../types/ImageSecurityTypes";

describe("LayerSecretScanner", () => {
  const scanner = new LayerSecretScanner();

  it("flags an ARG with a secret-looking name and inline value", () => {
    const violations = scanner.scan({ content: "ARG API_KEY=sk-abcdef1234567890\n" });
    assert.equal(violations.length, 1);
    assert.equal(violations[0].category, ImageViolationCategory.SECRET_IN_LAYER);
    assert.equal(violations[0].cleanable, false);
  });

  it("flags an ENV with a secret-looking name even without an inline value", () => {
    const violations = scanner.scan({ content: "ENV DATABASE_PASSWORD\n" });
    assert.equal(violations.length, 1);
  });

  it("does not flag a non-secret ARG/ENV", () => {
    const violations = scanner.scan({ content: "ARG NODE_ENV=production\nENV PORT=3000\n" });
    assert.equal(violations.length, 0);
  });

  it("flags COPY of an .env file into the image", () => {
    const violations = scanner.scan({ content: "COPY .env .env\n" });
    assert.ok(violations.some((v) => v.category === ImageViolationCategory.SECRET_IN_LAYER));
  });

  it("never reports a violation as cleanable — secrets always force BLOCKED", () => {
    const violations = scanner.scan({
      content: "ARG API_KEY=secret\nENV SESSION_TOKEN=abc\nCOPY .env.production .env.production\n",
    });
    assert.equal(violations.length, 3);
    assert.ok(violations.every((v) => v.cleanable === false));
  });
});
