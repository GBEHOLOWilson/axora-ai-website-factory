import assert from "node:assert/strict";
import { test } from "node:test";
import { XSSScanner } from "../XSSScanner";
import type { GeneratedProject } from "../types";

function project(content: string): GeneratedProject {
  return { files: [{ path: "src/Article.tsx", content }] };
}

test("flags dangerouslySetInnerHTML fed with a dynamic variable", () => {
  const scanner = new XSSScanner();
  const result = scanner.scan(project("<div dangerouslySetInnerHTML={{ __html: article.body }} />"));

  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0]!.category, "XSS_DANGEROUS_HTML");
  assert.equal(result.violations[0]!.cleanable, false);
});

test("flags dangerouslySetInnerHTML fed with a template literal interpolation", () => {
  const scanner = new XSSScanner();
  const result = scanner.scan(project("<div dangerouslySetInnerHTML={{ __html: `<b>${name}</b>` }} />"));

  assert.equal(result.violations.length, 1);
});

test("does not flag a static string literal", () => {
  const scanner = new XSSScanner();
  const result = scanner.scan(project('<div dangerouslySetInnerHTML={{ __html: "<b>Static</b>" }} />'));

  assert.equal(result.violations.length, 0);
});

test("does not flag normal JSX with no dangerouslySetInnerHTML at all", () => {
  const scanner = new XSSScanner();
  const result = scanner.scan(project("<h1>{title}</h1>"));

  assert.equal(result.violations.length, 0);
});

test("scans multiple occurrences across the same file", () => {
  const scanner = new XSSScanner();
  const content = [
    '<div dangerouslySetInnerHTML={{ __html: "<b>ok</b>" }} />',
    "<span dangerouslySetInnerHTML={{ __html: userBio }} />",
  ].join("\n");
  const result = scanner.scan(project(content));

  assert.equal(result.violations.length, 1); // only the dynamic one
});
