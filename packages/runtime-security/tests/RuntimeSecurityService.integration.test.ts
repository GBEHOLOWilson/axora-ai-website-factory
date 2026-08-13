import test from "node:test";
import assert from "node:assert/strict";
import { RuntimeSecurityService } from "../RuntimeSecurityService";
import { RuntimeSecurityPolicy } from "../RuntimeSecurityPolicy";
import { RuntimeRiskScore } from "../RuntimeRiskScore";
import { RuntimeSecurityLogger } from "../RuntimeSecurityLogger";
import { RuntimeSecurityReportBuilder } from "../RuntimeSecurityReport";
import { RateLimitScanner } from "../RateLimitScanner";
import { SecurityHeadersScanner } from "../SecurityHeadersScanner";
import { ErrorLeakageScanner } from "../ErrorLeakageScanner";
import { PayloadLimitScanner } from "../PayloadLimitScanner";
import { ProcessResilienceScanner } from "../ProcessResilienceScanner";
import { ProjectFile, RuntimeSecurityInput } from "../types";

function buildService(): RuntimeSecurityService {
  const policy = new RuntimeSecurityPolicy();
  return new RuntimeSecurityService(
    [
      new RateLimitScanner(),
      new SecurityHeadersScanner(),
      new ErrorLeakageScanner(),
      new PayloadLimitScanner(),
      new ProcessResilienceScanner(),
    ],
    policy,
    new RuntimeRiskScore(policy),
    new RuntimeSecurityLogger(),
    new RuntimeSecurityReportBuilder()
  );
}

function input(files: ProjectFile[], sensitivity: "LOW" | "MEDIUM" | "HIGH" = "MEDIUM"): RuntimeSecurityInput {
  return {
    files,
    projectContext: { projectId: "hackathon-demo", projectType: "vitrine", sensitivity },
  };
}

test("RuntimeSecurityService: PASS when nothing is wrong", () => {
  const service = buildService();
  const files: ProjectFile[] = [
    {
      path: "src/server.ts",
      content:
        `import helmet from "@fastify/helmet";\n` +
        `import rateLimit from "@fastify/rate-limit";\n` +
        `const app = fastify({ bodyLimit: 1048576 });\n` +
        `app.register(helmet);\n` +
        `app.register(rateLimit);\n` +
        `process.on("uncaughtException", (e) => console.error(e));\n` +
        `process.on("unhandledRejection", (r) => console.error(r));\n` +
        `app.setErrorHandler((err, req, reply) => {\n  reply.send({ error: "Internal Server Error" });\n});`,
    },
  ];

  const result = service.run(input(files));

  assert.equal(result.status, "PASS");
  assert.equal(result.riskScore, 0);
  assert.equal(result.violations.length, 0);
});

test("RuntimeSecurityService: CLEANED when every finding is auto-fixable, even with a high aggregated score", () => {
  const service = buildService();
  // Deliberately combines several MEDIUM/HIGH findings whose summed
  // severity weight would look BLOCKED-worthy if the service naively
  // gated on the pre-cleanup score — this is the exact class of bug
  // found and fixed in Layer 5 (Image Security) and re-verified in
  // Layer 6: the service must attempt cleanup before ever deciding to
  // block.
  const files: ProjectFile[] = [
    {
      path: "src/server.ts",
      content:
        `const app = fastify();\n` + // missing headers (MEDIUM) + missing bodyLimit (MEDIUM) + missing process handlers (HIGH)
        `app.setErrorHandler((err, req, reply) => {\n  reply.send(err.stack);\n});`, // error leakage (HIGH)
    },
  ];

  const result = service.run(input(files));

  assert.equal(result.status, "CLEANED");
  assert.ok(result.violations.length >= 3, "expected multiple auto-fixed findings to remain listed for transparency");
  assert.ok(
    result.violations.every((v) => v.autoFixed || v.category === "MISSING_RATE_LIMIT"),
    "every remaining violation must either be auto-fixed or the LOW, non-blocking rate-limit recommendation"
  );

  // The cleaned output must actually contain the fixes.
  const cleanedContent = result.sanitizedFiles[0].content;
  assert.match(cleanedContent, /bodyLimit:\s*1048576/);
  assert.match(cleanedContent, /X-Frame-Options/);
  assert.match(cleanedContent, /uncaughtException/);
  assert.doesNotMatch(cleanedContent, /err\.stack/);
});

test("RuntimeSecurityService: rate limiting alone never blocks or prevents PASS-adjacent cleanup", () => {
  const service = buildService();
  const files: ProjectFile[] = [
    {
      path: "src/server.ts",
      content:
        `import helmet from "@fastify/helmet";\n` +
        `const app = fastify({ bodyLimit: 1048576 });\n` +
        `app.register(helmet);\n` +
        `process.on("uncaughtException", (e) => console.error(e));\n` +
        `process.on("unhandledRejection", (r) => console.error(r));\n` +
        `app.setErrorHandler((err, req, reply) => {\n  reply.send({ error: "Internal Server Error" });\n});`,
    },
  ];

  const result = service.run(input(files));

  assert.equal(result.status, "CLEANED");
  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0].category, "MISSING_RATE_LIMIT");
});

test("RuntimeSecurityService: logs exactly one entry per run", () => {
  const policy = new RuntimeSecurityPolicy();
  const logger = new RuntimeSecurityLogger();
  const service = new RuntimeSecurityService(
    [new RateLimitScanner()],
    policy,
    new RuntimeRiskScore(policy),
    logger,
    new RuntimeSecurityReportBuilder()
  );

  service.run(input([{ path: "src/server.ts", content: `const app = fastify();` }]));

  assert.equal(logger.getEntries().length, 1);
  assert.equal(logger.getEntries()[0].projectId, "hackathon-demo");
});

test("RuntimeSecurityService: executionTimeMs is always reported and non-negative", () => {
  const service = buildService();
  const result = service.run(input([{ path: "src/utils.ts", content: "export const noop = () => {};" }]));

  assert.equal(result.status, "PASS");
  assert.ok(result.executionTimeMs >= 0);
});
