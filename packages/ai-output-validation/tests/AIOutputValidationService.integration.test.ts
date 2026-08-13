import assert from "node:assert/strict";
import { test } from "node:test";
import { createAIOutputValidationService } from "../index";
import type { ProjectContext } from "../types";

const projectContext: ProjectContext = {
  projectId: "proj-hackathon-demo",
  projectType: "showcase-website",
  sector: "bakery",
  securityPolicyLevel: "MEDIUM",
};

test("PASS: clean, well-formed output passes with an empty violation list", async () => {
  const service = createAIOutputValidationService("MEDIUM");
  const result = await service.validate({
    rawOutput: {
      files: [{ path: "src/App.tsx", content: "export default function App() { return <h1>Bakery</h1>; }" }],
      dependencies: ["react", "tailwindcss"],
    },
    projectContext,
    retryCount: 0,
    maxRetries: 2,
  });

  assert.equal(result.status, "PASS");
  assert.equal(result.violations.length, 0);
  assert.equal(result.riskScore, 0);
});

test("CLEANED: dangerous-but-repairable content is sanitized and shipped", async () => {
  const service = createAIOutputValidationService("MEDIUM");
  const result = await service.validate({
    rawOutput: {
      files: [
        {
          path: "src/App.tsx",
          content: '<div onclick="track()">Bakery</div>',
        },
      ],
      dependencies: ["react"],
    },
    projectContext,
    retryCount: 0,
    maxRetries: 2,
  });

  assert.equal(result.status, "CLEANED");
  assert.ok(result.violations.length > 0);
  assert.notEqual(result.sanitizedOutput, null);
});

test("BLOCKED: combining several cleanable violations can still exceed the risk threshold", async () => {
  const service = createAIOutputValidationService("MEDIUM");
  const result = await service.validate({
    rawOutput: {
      files: [
        {
          path: "src/App.tsx",
          content: '<div onclick="track()">Bakery</div><script>ga("send")</script>',
        },
      ],
      dependencies: ["react"],
    },
    projectContext,
    retryCount: 0,
    maxRetries: 2,
  });

  // Individually cleanable, but the combined riskScore crosses the
  // policy's blockThreshold — the orchestrator must not ship it anyway.
  assert.equal(result.status, "BLOCKED");
});

test("RETRY then BLOCKED: invalid schema is retried once, then blocked once retries are exhausted", async () => {
  const service = createAIOutputValidationService("MEDIUM");

  const firstAttempt = await service.validate({
    rawOutput: { totally: "wrong shape" },
    projectContext,
    retryCount: 0,
    maxRetries: 1,
  });
  assert.equal(firstAttempt.status, "RETRY");

  const secondAttempt = await service.validate({
    rawOutput: { totally: "wrong shape" },
    projectContext,
    retryCount: 1,
    maxRetries: 1,
  });
  assert.equal(secondAttempt.status, "BLOCKED");
});

test("BLOCKED: non-cleanable critical content (eval) forces a block regardless of policy", async () => {
  const service = createAIOutputValidationService("LOW");
  const result = await service.validate({
    rawOutput: {
      files: [{ path: "src/danger.ts", content: "export const run = (i: string) => eval(i);" }],
      dependencies: [],
    },
    projectContext,
    retryCount: 0,
    maxRetries: 2,
  });

  assert.equal(result.status, "BLOCKED");
  assert.equal(result.sanitizedOutput, null);
});

test("BLOCKED: oversized output is rejected under a strict policy", async () => {
  const service = createAIOutputValidationService("HIGH");
  const bigContent = "x".repeat(2 * 1024 * 1024); // 2MB, over the 1MB HIGH-policy limit
  const result = await service.validate({
    rawOutput: { files: [{ path: "src/big.ts", content: bigContent }], dependencies: [] },
    projectContext,
    retryCount: 0,
    maxRetries: 2,
  });

  assert.equal(result.status, "BLOCKED");
  assert.equal(result.violations.some((v) => v.category === "OVERSIZED_OUTPUT"), true);
});

test("edge case: empty output is schema-valid and passes with no violations", async () => {
  const service = createAIOutputValidationService("MEDIUM");
  const result = await service.validate({
    rawOutput: { files: [], dependencies: [] },
    projectContext,
    retryCount: 0,
    maxRetries: 2,
  });

  assert.equal(result.status, "PASS");
});

test("edge case: a dangerous payload hidden inside a valid JSON string field is still caught", async () => {
  const service = createAIOutputValidationService("MEDIUM");
  const result = await service.validate({
    rawOutput: {
      files: [{ path: "src/Widget.tsx", content: '<img src=x onerror="steal()">' }],
      dependencies: [],
    },
    projectContext,
    retryCount: 0,
    maxRetries: 2,
  });

  assert.notEqual(result.status, "PASS");
  assert.equal(result.violations.some((v) => v.category === "INLINE_EVENT_HANDLER"), true);
});
