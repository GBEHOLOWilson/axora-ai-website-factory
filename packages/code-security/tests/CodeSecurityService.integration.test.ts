import assert from "node:assert/strict";
import { test } from "node:test";
import { createCodeSecurityService } from "../index";
import type { ProjectContext } from "../types";

const projectContext: ProjectContext = {
  projectId: "proj-hackathon-demo",
  projectType: "showcase-website",
  sector: "bakery",
  securityPolicyLevel: "MEDIUM",
};

test("PASS: a clean assembled project has no violations", async () => {
  const service = createCodeSecurityService("MEDIUM");
  const result = await service.scan({
    project: {
      files: [
        { path: "src/App.tsx", content: "export default function App() { return <h1>Bakery</h1>; }" },
        { path: "src/server.ts", content: "app.use(cors({ origin: 'https://myapp.com' }));" },
      ],
    },
    projectContext,
  });

  assert.equal(result.status, "PASS");
  assert.equal(result.violations.length, 0);
  assert.notEqual(result.sanitizedProject, null);
});

test("CLEANED: an insecure cookie is auto-repaired and shipped", async () => {
  const service = createCodeSecurityService("MEDIUM");
  const result = await service.scan({
    project: {
      files: [{ path: "src/server.ts", content: 'res.cookie("session", token);' }],
    },
    projectContext,
  });

  assert.equal(result.status, "CLEANED");
  assert.notEqual(result.sanitizedProject, null);
  assert.match(result.sanitizedProject!.files[0]!.content, /httpOnly/);
});

test("BLOCKED: SQL injection forces a block regardless of policy", async () => {
  const service = createCodeSecurityService("LOW");
  const result = await service.scan({
    project: {
      files: [{ path: "src/db.ts", content: "db.query(`SELECT * FROM users WHERE id = ${userId}`);" }],
    },
    projectContext,
  });

  assert.equal(result.status, "BLOCKED");
  assert.equal(result.sanitizedProject, null);
});

test("BLOCKED: dangerouslySetInnerHTML with dynamic content forces a block", async () => {
  const service = createCodeSecurityService("MEDIUM");
  const result = await service.scan({
    project: {
      files: [{ path: "src/Comment.tsx", content: "<div dangerouslySetInnerHTML={{ __html: comment.body }} />" }],
    },
    projectContext,
  });

  assert.equal(result.status, "BLOCKED");
});

test("BLOCKED: several individually-cleanable findings can still cross the risk threshold", async () => {
  const service = createCodeSecurityService("MEDIUM");
  const result = await service.scan({
    project: {
      files: [
        {
          path: "src/server.ts",
          content: [
            'res.setHeader("Access-Control-Allow-Origin", "*");',
            'res.cookie("session", token);',
            'const apiKey = "sk_test_FAKEFAKEFAKEFAKE0000EXAMPLE";',
          ].join("\n"),
        },
      ],
    },
    projectContext,
  });

  // CORS(40) + cookie(40) + secret(65) => risk >= MEDIUM's 70 threshold.
  assert.equal(result.status, "BLOCKED");
});

test("edge case: an empty project passes trivially", async () => {
  const service = createCodeSecurityService("MEDIUM");
  const result = await service.scan({ project: { files: [] }, projectContext });

  assert.equal(result.status, "PASS");
});

test("edge case: a dangerous pattern hidden inside an otherwise ordinary file is still caught", async () => {
  const service = createCodeSecurityService("HIGH");
  const result = await service.scan({
    project: {
      files: [
        {
          path: "src/utils.ts",
          content: "export function run(cmd) {\n  // TODO: refactor\n  execSync(`do-thing ${cmd}`);\n}",
        },
      ],
    },
    projectContext,
  });

  assert.equal(result.status, "BLOCKED");
  assert.equal(result.violations.some((v) => v.category === "COMMAND_INJECTION"), true);
});
