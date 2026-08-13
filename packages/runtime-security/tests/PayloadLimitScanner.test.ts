import test from "node:test";
import assert from "node:assert/strict";
import { PayloadLimitScanner } from "../PayloadLimitScanner";
import { ProjectFile, ProjectContext } from "../types";

const projectContext: ProjectContext = { projectId: "p1", projectType: "vitrine", sensitivity: "MEDIUM" };

test("PayloadLimitScanner: flags fastify() with no arguments", () => {
  const scanner = new PayloadLimitScanner();
  const files: ProjectFile[] = [{ path: "src/server.ts", content: `const app = fastify();` }];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 1);
  assert.equal(violations[0].autoFixed, true);
});

test("PayloadLimitScanner: flags fastify({...}) missing bodyLimit among other options", () => {
  const scanner = new PayloadLimitScanner();
  const files: ProjectFile[] = [{ path: "src/server.ts", content: `const app = fastify({ logger: true });` }];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 1);
});

test("PayloadLimitScanner: passes when bodyLimit is already explicit", () => {
  const scanner = new PayloadLimitScanner();
  const files: ProjectFile[] = [
    { path: "src/server.ts", content: `const app = fastify({ logger: true, bodyLimit: 2000000 });` },
  ];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 0);
});

test("PayloadLimitScanner: clean() injects bodyLimit into an empty call", () => {
  const scanner = new PayloadLimitScanner();
  const files: ProjectFile[] = [{ path: "src/server.ts", content: `const app = fastify();` }];

  const cleaned = scanner.clean(files);

  assert.match(cleaned[0].content, /fastify\(\{\s*bodyLimit:\s*1048576\s*\}\)/);
});

test("PayloadLimitScanner: clean() preserves existing options while adding bodyLimit", () => {
  const scanner = new PayloadLimitScanner();
  const files: ProjectFile[] = [{ path: "src/server.ts", content: `const app = fastify({ logger: true });` }];

  const cleaned = scanner.clean(files);

  assert.match(cleaned[0].content, /bodyLimit:\s*1048576/);
  assert.match(cleaned[0].content, /logger:\s*true/);

  const rescanned = scanner.scan({ files: cleaned, projectContext });
  assert.equal(rescanned.length, 0);
});
