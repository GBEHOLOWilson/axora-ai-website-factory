/**
 * SchemaValidator.test.ts
 *
 * Written in a framework-agnostic style (plain assert-and-throw) so it
 * runs unmodified under Node's built-in test runner, Jest, or Vitest —
 * see README.md section 10 for exact commands. This sandbox has no
 * network access to install a test framework, so these are provided as
 * source ready to run in your own environment, not executed here.
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { SchemaValidator } from "../SchemaValidator";

test("accepts a well-formed generated project", () => {
  const validator = new SchemaValidator();
  const result = validator.validate({
    files: [{ path: "src/App.tsx", content: "export default function App() { return null; }" }],
    dependencies: ["react"],
  });

  assert.equal(result.valid, true);
});

test("accepts a JSON string and parses it", () => {
  const validator = new SchemaValidator();
  const raw = JSON.stringify({ files: [], dependencies: [] });
  const result = validator.validate(raw);

  assert.equal(result.valid, true);
});

test("rejects output missing the files array", () => {
  const validator = new SchemaValidator();
  const result = validator.validate({ dependencies: [] });

  assert.equal(result.valid, false);
  if (!result.valid) {
    assert.match(result.errors.join(" "), /files/);
  }
});

test("rejects malformed JSON strings", () => {
  const validator = new SchemaValidator();
  const result = validator.validate("{ not valid json");

  assert.equal(result.valid, false);
});

test("rejects a file entry with a non-string content field", () => {
  const validator = new SchemaValidator();
  const result = validator.validate({
    files: [{ path: "a.ts", content: 123 }],
    dependencies: [],
  });

  assert.equal(result.valid, false);
});
