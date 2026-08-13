import test from "node:test";
import assert from "node:assert/strict";
import { SecurityHeadersScanner } from "../SecurityHeadersScanner";
import { ProjectFile, ProjectContext } from "../types";

const projectContext: ProjectContext = { projectId: "p1", projectType: "vitrine", sensitivity: "MEDIUM" };

test("SecurityHeadersScanner: flags a server with no header mechanism", () => {
  const scanner = new SecurityHeadersScanner();
  const files: ProjectFile[] = [
    { path: "src/server.ts", content: `const app = fastify();\napp.listen({ port: 3000 });` },
  ];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 1);
  assert.equal(violations[0].category, "MISSING_SECURITY_HEADER");
  assert.equal(violations[0].autoFixed, true);
});

test("SecurityHeadersScanner: passes when @fastify/helmet is present", () => {
  const scanner = new SecurityHeadersScanner();
  const files: ProjectFile[] = [
    {
      path: "src/server.ts",
      content: `import helmet from "@fastify/helmet";\nconst app = fastify();\napp.register(helmet);`,
    },
  ];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 0);
});

test("SecurityHeadersScanner: clean() injects an onSend hook right after instantiation", () => {
  const scanner = new SecurityHeadersScanner();
  const files: ProjectFile[] = [
    { path: "src/server.ts", content: `const app = fastify();\napp.listen({ port: 3000 });` },
  ];

  const cleaned = scanner.clean(files);
  const content = cleaned[0].content;

  assert.match(content, /app\.addHook\("onSend"/);
  assert.match(content, /X-Content-Type-Options/);
  assert.match(content, /X-Frame-Options/);
  assert.match(content, /Strict-Transport-Security/);
  assert.match(content, /Content-Security-Policy/);
  // The original listen() call must survive untouched.
  assert.match(content, /app\.listen\(\{ port: 3000 \}\);/);
});

test("SecurityHeadersScanner: re-scanning cleaned output reports no violation", () => {
  const scanner = new SecurityHeadersScanner();
  const files: ProjectFile[] = [
    { path: "src/server.ts", content: `const app = fastify();\napp.listen({ port: 3000 });` },
  ];

  const cleaned = scanner.clean(files);
  const violations = scanner.scan({ files: cleaned, projectContext });

  assert.equal(violations.length, 0);
});

test("SecurityHeadersScanner: ignores a project with no Fastify entry point", () => {
  const scanner = new SecurityHeadersScanner();
  const files: ProjectFile[] = [{ path: "src/utils.ts", content: "export const noop = () => {};" }];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 0);
});
