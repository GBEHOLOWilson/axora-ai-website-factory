import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { CiCdPipelineVerifier } from "../CiCdPipelineVerifier.js";
import type { ProjectFile } from "../types/index.js";

describe("CiCdPipelineVerifier", () => {
  test("no pipeline file → flags CICD_PIPELINE_MISSING and auto-generates a scaffold", () => {
    const verifier = new CiCdPipelineVerifier();
    const { violations, patchedFiles } = verifier.check([{ path: "package.json", content: "{}" }]);

    assert.equal(violations.length, 1);
    assert.equal(violations[0]!.category, "CICD_PIPELINE_MISSING");
    assert.equal(violations[0]!.fixed, true);
    assert.equal(patchedFiles.length, 1);
    assert.equal(patchedFiles[0]!.path, ".gitlab-ci.yml");
    assert.match(patchedFiles[0]!.content, /sast/);
    assert.match(patchedFiles[0]!.content, /dast/);
  });

  test("pipeline exists but is missing some expected stages", () => {
    const verifier = new CiCdPipelineVerifier();
    const files: ProjectFile[] = [
      { path: ".gitlab-ci.yml", content: "stages:\n  - sast\n  - build\njobs:\n  sast:\n    script: semgrep ." },
    ];
    const { violations, patchedFiles } = verifier.check(files);

    assert.equal(patchedFiles.length, 0);
    const categories = violations.map((v) => v.category);
    assert.ok(categories.includes("CICD_STAGE_MISSING"));
    // sast is present, so it should not be reported as missing
    assert.ok(!violations.some((v) => v.detail.toLowerCase().includes("sast")));
  });

  test("pipeline declares all expected stages → no violations", () => {
    const verifier = new CiCdPipelineVerifier();
    const files: ProjectFile[] = [
      {
        path: ".gitlab-ci.yml",
        content: "stages: [secret_detection, sast, sca, dast]\n# gitleaks, semgrep, trivy sca, owasp zap dast",
      },
    ];
    const { violations, patchedFiles } = verifier.check(files);
    assert.deepEqual(violations, []);
    assert.deepEqual(patchedFiles, []);
  });

  test("recognizes a GitHub Actions workflow path as a valid pipeline artifact", () => {
    const verifier = new CiCdPipelineVerifier();
    const files: ProjectFile[] = [
      { path: ".github/workflows/ci.yml", content: "jobs:\n  sast:\n  sca:\n  secret:\n  dast:" },
    ];
    const { violations } = verifier.check(files);
    assert.deepEqual(violations, []);
  });
});
