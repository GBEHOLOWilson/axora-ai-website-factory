import assert from "node:assert/strict";
import { test } from "node:test";
import { createDeploymentCompatibilityService } from "../index";
import type { DeploymentProject, ProjectContext } from "../types";

const projectContext: ProjectContext = { projectId: "proj-hackathon-demo", projectType: "showcase-website" };

function baseProject(overrides: Partial<DeploymentProject> = {}): DeploymentProject {
  return {
    files: [{ path: "src/App.tsx", content: "export default function App() { return null; }" }],
    packageJson: {
      engines: { node: "20.x" },
      scripts: { build: "next build", start: "next start" },
    },
    ...overrides,
  };
}

test("READY: a fully compatible static project has no violations", async () => {
  const service = createDeploymentCompatibilityService();
  const result = await service.check({
    project: baseProject(),
    declaredPort: 3000,
    wayhostOffer: "static",
    supportedNodeVersions: [18, 20, 22],
    projectContext,
  });

  assert.equal(result.status, "READY");
  assert.equal(result.readinessScore, 100);
  assert.notEqual(result.sanitizedProject, null);
});

test("FIXABLE: a port mismatch alone is auto-corrected, not blocking", async () => {
  const service = createDeploymentCompatibilityService();
  const result = await service.check({
    project: baseProject({
      files: [{ path: "src/server.ts", content: "app.listen(8080);" }],
    }),
    declaredPort: 8080,
    wayhostOffer: "ssr",
    supportedNodeVersions: [18, 20, 22],
    projectContext,
  });

  assert.equal(result.status, "FIXABLE");
  assert.notEqual(result.sanitizedProject, null);
  assert.match(result.sanitizedProject!.files[0]!.content, /\.listen\(\s*3000\)/);
});

test("NOT_READY: an unsupported Node version blocks regardless of everything else", async () => {
  const service = createDeploymentCompatibilityService();
  const result = await service.check({
    project: baseProject({ packageJson: { engines: { node: "14.x" }, scripts: { build: "b", start: "s" } } }),
    declaredPort: 3000,
    wayhostOffer: "static",
    supportedNodeVersions: [18, 20, 22],
    projectContext,
  });

  assert.equal(result.status, "NOT_READY");
  assert.equal(result.sanitizedProject, null);
});

test("NOT_READY: SSR code against a static offer blocks even with no other issues", async () => {
  const service = createDeploymentCompatibilityService();
  const result = await service.check({
    project: baseProject({ files: [{ path: "src/pages/api/hello.ts", content: "export default function h(){}" }] }),
    declaredPort: 3000,
    wayhostOffer: "static",
    supportedNodeVersions: [18, 20, 22],
    projectContext,
  });

  assert.equal(result.status, "NOT_READY");
});

test("FIXABLE, not NOT_READY: several individually-fixable issues combine without forcing a block (Layer 5's bug class, verified fixed here)", async () => {
  const service = createDeploymentCompatibilityService();
  const result = await service.check({
    project: {
      files: [
        { path: "src/server.ts", content: "app.listen(8080);\nconst db = process.env.DATABASE_URL;\nconst mail = process.env.MAIL_KEY;" },
      ],
      packageJson: {
        engines: { node: "20.x" },
        scripts: { build: "next build", start: "next start" },
      },
    },
    declaredPort: 8080,
    wayhostOffer: "ssr",
    supportedNodeVersions: [18, 20, 22],
    projectContext,
  });

  // Port mismatch (MEDIUM) + 2 missing env vars (MEDIUM each) — every
  // single one is fixable, so despite three combined findings the
  // service must NOT block.
  assert.equal(result.status, "FIXABLE");
  assert.notEqual(result.sanitizedProject, null);
  assert.ok(result.readinessScore < 100); // score reflects the findings...
  assert.notEqual(result.status, "NOT_READY"); // ...but never gates the decision alone
});

test("edge case: an empty project with a minimal valid package.json is READY", async () => {
  const service = createDeploymentCompatibilityService();
  const result = await service.check({
    project: {
      files: [],
      packageJson: { engines: { node: "20.x" }, scripts: { build: "b", start: "s" } },
    },
    declaredPort: 3000,
    wayhostOffer: "static",
    supportedNodeVersions: [18, 20, 22],
    projectContext,
  });

  assert.equal(result.status, "READY");
});

test("edge case: a project mixing one non-fixable issue among several fixable ones is still NOT_READY", async () => {
  const service = createDeploymentCompatibilityService();
  const result = await service.check({
    project: {
      files: [
        {
          path: "src/server.ts",
          content: "app.listen(8080);\nconst k = process.env.SOME_KEY;",
        },
      ],
      packageJson: {
        engines: { node: "14.x" }, // unsupported -> non-fixable
        scripts: { build: "next build", start: "next start" },
      },
    },
    declaredPort: 8080,
    wayhostOffer: "ssr",
    supportedNodeVersions: [18, 20, 22],
    projectContext,
  });

  assert.equal(result.status, "NOT_READY");
  assert.equal(result.violations.some((v) => v.fixable === false), true);
  assert.equal(result.violations.some((v) => v.fixable === true), true); // fixable ones present too
});
