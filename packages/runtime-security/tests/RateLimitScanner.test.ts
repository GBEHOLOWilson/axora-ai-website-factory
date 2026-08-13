import test from "node:test";
import assert from "node:assert/strict";
import { RateLimitScanner } from "../RateLimitScanner";
import { ProjectFile, ProjectContext } from "../types";

const projectContext: ProjectContext = { projectId: "p1", projectType: "vitrine", sensitivity: "MEDIUM" };

function makeFiles(serverContent: string): ProjectFile[] {
  return [{ path: "src/server.ts", content: serverContent }];
}

test("RateLimitScanner: flags a Fastify server with no rate limiter", () => {
  const scanner = new RateLimitScanner();
  const files = makeFiles(`const app = fastify();\napp.listen({ port: 3000 });`);

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 1);
  assert.equal(violations[0].category, "MISSING_RATE_LIMIT");
  assert.equal(violations[0].severity, "LOW");
  assert.equal(violations[0].autoFixed, false);
});

test("RateLimitScanner: passes when @fastify/rate-limit is registered", () => {
  const scanner = new RateLimitScanner();
  const files = makeFiles(
    `import rateLimit from "@fastify/rate-limit";\nconst app = fastify();\napp.register(rateLimit);`
  );

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 0);
});

test("RateLimitScanner: ignores projects with no Fastify entry point at all", () => {
  const scanner = new RateLimitScanner();
  const files: ProjectFile[] = [{ path: "src/utils.ts", content: "export const add = (a: number, b: number) => a + b;" }];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 0);
});

test("RateLimitScanner: clean() never modifies files, by design", () => {
  const scanner = new RateLimitScanner();
  const files = makeFiles(`const app = fastify();`);

  const cleaned = scanner.clean(files);

  assert.deepEqual(cleaned, files);
});
