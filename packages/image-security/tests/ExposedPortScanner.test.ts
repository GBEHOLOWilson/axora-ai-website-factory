import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { ExposedPortScanner } from "../ExposedPortScanner";
import { ImageViolationCategory } from "../types/ImageSecurityTypes";

describe("ExposedPortScanner", () => {
  const scanner = new ExposedPortScanner();

  it("flags a sensitive port (SSH) as cleanable", () => {
    const violations = scanner.scan({ content: "EXPOSE 22\n" });
    assert.equal(violations.length, 1);
    assert.equal(violations[0].cleanable, true);
  });

  it("does not flag standard web ports", () => {
    const violations = scanner.scan({ content: "EXPOSE 3000\nEXPOSE 443\n" });
    assert.equal(violations.length, 0);
  });

  it("flags an unrecognised port as non-cleanable, informational", () => {
    const violations = scanner.scan({ content: "EXPOSE 9999\n" });
    assert.equal(violations.length, 1);
    assert.equal(violations[0].cleanable, false);
  });

  it("handles multiple ports on a single EXPOSE line", () => {
    const violations = scanner.scan({ content: "EXPOSE 3000 5432 6379\n" });
    const categories = violations.map((v) => v.category);
    assert.equal(categories.length, 2); // 3000 is fine, 5432 and 6379 are sensitive
    assert.ok(categories.every((c) => c === ImageViolationCategory.UNNECESSARY_EXPOSED_PORT));
  });

  it("sanitize() removes only the sensitive EXPOSE line, keeps the legitimate one", () => {
    const dockerfile = { content: "FROM node:20-alpine\nEXPOSE 3000\nEXPOSE 22\n" };
    const violations = scanner.scan(dockerfile);
    const cleaned = scanner.sanitize(dockerfile, violations);
    assert.match(cleaned.content, /EXPOSE 3000/);
    assert.doesNotMatch(cleaned.content, /EXPOSE 22/);
  });
});
