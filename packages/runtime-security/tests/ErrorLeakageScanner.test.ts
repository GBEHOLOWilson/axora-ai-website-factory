import test from "node:test";
import assert from "node:assert/strict";
import { ErrorLeakageScanner } from "../ErrorLeakageScanner";
import { ProjectFile, ProjectContext } from "../types";

const projectContext: ProjectContext = { projectId: "p1", projectType: "vitrine", sensitivity: "MEDIUM" };

test("ErrorLeakageScanner: flags a raw stack trace sent to the client", () => {
  const scanner = new ErrorLeakageScanner();
  const files: ProjectFile[] = [
    {
      path: "src/routes.ts",
      content: `app.setErrorHandler((err, req, reply) => {\n  reply.send(err.stack);\n});`,
    },
  ];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 1);
  assert.equal(violations[0].severity, "HIGH");
  assert.equal(violations[0].autoFixed, true);
});

test("ErrorLeakageScanner: flags a raw error object sent to the client", () => {
  const scanner = new ErrorLeakageScanner();
  const files: ProjectFile[] = [
    {
      path: "src/routes.ts",
      content: `try {\n  doWork();\n} catch (err) {\n  reply.send(err);\n}`,
    },
  ];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 1);
});

test("ErrorLeakageScanner: passes a generic error response", () => {
  const scanner = new ErrorLeakageScanner();
  const files: ProjectFile[] = [
    {
      path: "src/routes.ts",
      content: `catch (err) {\n  console.error(err);\n  reply.send({ error: "Internal Server Error" });\n}`,
    },
  ];

  const violations = scanner.scan({ files, projectContext });

  assert.equal(violations.length, 0);
});

test("ErrorLeakageScanner: clean() rewrites every leaking pattern to a generic message", () => {
  const scanner = new ErrorLeakageScanner();
  const files: ProjectFile[] = [
    {
      path: "src/routes.ts",
      content: `reply.send(err.stack);\nreply.send(error);`,
    },
  ];

  const cleaned = scanner.clean(files);

  assert.doesNotMatch(cleaned[0].content, /\.stack/);
  assert.equal((cleaned[0].content.match(/Internal Server Error/g) ?? []).length, 2);
});

test("ErrorLeakageScanner: cleaned output re-scans clean", () => {
  const scanner = new ErrorLeakageScanner();
  const files: ProjectFile[] = [{ path: "src/routes.ts", content: `reply.send(err.stack);` }];

  const cleaned = scanner.clean(files);
  const violations = scanner.scan({ files: cleaned, projectContext });

  assert.equal(violations.length, 0);
});
