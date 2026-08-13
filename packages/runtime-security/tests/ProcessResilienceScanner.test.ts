import test from "node:test";
import assert from "node:assert/strict";
import { ProcessResilienceScanner } from "../ProcessResilienceScanner";
import { ProjectFile, ProjectContext } from "../types";

const projectContext: ProjectContext = { projectId: "p1", projectType: "vitrine", sensitivity: "MEDIUM" };

test("ProcessResilienceScanner: flags a server missing both handlers", () => {
  const scanner = new ProcessResilienceScanner();
  const files: ProjectFile[] = [{ path: "src/server.ts", content: `const app = fastify();\napp.listen();` }];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 1);
  assert.match(violations[0].detail, /uncaughtException/);
  assert.match(violations[0].detail, /unhandledRejection/);
});

test("ProcessResilienceScanner: passes when both handlers already exist", () => {
  const scanner = new ProcessResilienceScanner();
  const files: ProjectFile[] = [
    {
      path: "src/server.ts",
      content:
        `const app = fastify();\n` +
        `process.on("uncaughtException", (e) => console.error(e));\n` +
        `process.on("unhandledRejection", (r) => console.error(r));`,
    },
  ];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 0);
});

test("ProcessResilienceScanner: clean() appends only the missing handler", () => {
  const scanner = new ProcessResilienceScanner();
  const files: ProjectFile[] = [
    {
      path: "src/server.ts",
      content: `const app = fastify();\nprocess.on("uncaughtException", (e) => console.error(e));`,
    },
  ];

  const cleaned = scanner.clean(files);

  assert.equal((cleaned[0].content.match(/uncaughtException/g) ?? []).length, 1);
  assert.match(cleaned[0].content, /unhandledRejection/);

  const rescanned = scanner.scan({ files: cleaned, projectContext });
  assert.equal(rescanned.length, 0);
});

test("ProcessResilienceScanner: ignores a project with no Fastify entry point", () => {
  const scanner = new ProcessResilienceScanner();
  const files: ProjectFile[] = [{ path: "src/utils.ts", content: "export const noop = () => {};" }];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 0);
});
