import assert from "node:assert/strict";
import { test } from "node:test";
import { ContentSecurityScanner } from "../ContentSecurityScanner";
import type { GeneratedProjectOutput } from "../types";

function project(content: string): GeneratedProjectOutput {
  return { files: [{ path: "src/Page.tsx", content }], dependencies: [] };
}

test("removes inline <script> tags and flags them", () => {
  const scanner = new ContentSecurityScanner();
  const result = scanner.scan(project('<div>Hello</div><script>alert(1)</script>'));

  assert.equal(result.violations.some((v) => v.category === "INLINE_SCRIPT"), true);
  const output = result.output as GeneratedProjectOutput;
  assert.equal(/<script[\s>]/i.test(output.files[0]!.content), false);
});

test("strips inline event handlers", () => {
  const scanner = new ContentSecurityScanner();
  const result = scanner.scan(project('<button onclick="doEvil()">Click</button>'));

  assert.equal(result.violations.some((v) => v.category === "INLINE_EVENT_HANDLER"), true);
  const output = result.output as GeneratedProjectOutput;
  assert.equal(output.files[0]!.content.includes("onclick"), false);
});

test("flags eval() as non-cleanable", () => {
  const scanner = new ContentSecurityScanner();
  const result = scanner.scan(project('const run = () => eval(userInput);'));

  const violation = result.violations.find((v) => v.category === "EVAL_USAGE");
  assert.ok(violation);
  assert.equal(violation!.cleanable, false);
});

test("adds a sandbox attribute to unsandboxed iframes instead of deleting them", () => {
  const scanner = new ContentSecurityScanner();
  const result = scanner.scan(project('<iframe src="https://maps.example.com"></iframe>'));

  const output = result.output as GeneratedProjectOutput;
  assert.match(output.files[0]!.content, /sandbox=/);
  assert.match(output.files[0]!.content, /<iframe/); // element preserved, not stripped
});

test("passes clean markup through untouched", () => {
  const scanner = new ContentSecurityScanner();
  const result = scanner.scan(project("<h1>Welcome to our bakery</h1>"));

  assert.equal(result.violations.length, 0);
});
