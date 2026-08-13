import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { BaseImageScanner } from "../BaseImageScanner";
import { DockerfileLintScanner } from "../DockerfileLintScanner";
import { ExposedPortScanner } from "../ExposedPortScanner";
import { ImageSecurityLogger } from "../ImageSecurityLogger";
import { ImageSecurityPolicy } from "../ImageSecurityPolicy";
import { ImageSecurityReport } from "../ImageSecurityReport";
import { ImageSecurityService } from "../ImageSecurityService";
import { LayerSecretScanner } from "../LayerSecretScanner";
import { IImageSecurityLogger } from "../interfaces";
import {
  ImagePolicyLevel,
  ImageSecurityContextDto,
  ImageSecurityLogEntryDto,
  ImageSecurityStatus,
} from "../types/ImageSecurityTypes";

class InMemoryLogger implements IImageSecurityLogger {
  public entries: ImageSecurityLogEntryDto[] = [];
  public log(entry: ImageSecurityLogEntryDto): void {
    this.entries.push(entry);
  }
}

function buildService(logger: IImageSecurityLogger = new ImageSecurityLogger()) {
  return new ImageSecurityService(
    new DockerfileLintScanner(),
    new BaseImageScanner(),
    new LayerSecretScanner(),
    new ExposedPortScanner(),
    new ImageSecurityPolicy(),
    logger,
    new ImageSecurityReport(),
  );
}

function context(content: string, policy = ImagePolicyLevel.MEDIUM): ImageSecurityContextDto {
  return {
    dockerfile: { content },
    projectId: "project-1",
    projectType: "showcase-website",
    securityPolicy: policy,
  };
}

describe("ImageSecurityService (integration)", () => {
  it("PASSes a well-hardened Dockerfile", async () => {
    const service = buildService();
    const content = [
      "FROM node:20.11.1-alpine3.19 AS builder",
      "WORKDIR /app",
      "COPY . .",
      "RUN npm ci && npm run build",
      "",
      "FROM node:20.11.1-alpine3.19",
      "WORKDIR /app",
      "COPY --from=builder /app/dist ./dist",
      "USER node",
      "EXPOSE 3000",
      "HEALTHCHECK --interval=30s CMD wget -qO- http://localhost:3000/health || exit 1",
      "CMD [\"node\", \"dist/index.js\"]",
      "",
    ].join("\n");

    const result = await service.evaluate(context(content));
    assert.equal(result.status, ImageSecurityStatus.PASS);
    assert.equal(result.violations.length, 0);
  });

  it("CLEANS a Dockerfile with only mechanically-fixable issues", async () => {
    const service = buildService();
    const content = [
      "FROM node:20.11.1-alpine3.19",
      "WORKDIR /app",
      "COPY . .",
      "EXPOSE 22",
      "CMD [\"node\", \"server.js\"]",
      "",
    ].join("\n");

    const result = await service.evaluate(context(content));

    assert.equal(result.status, ImageSecurityStatus.CLEANED);
    assert.ok(result.sanitizedDockerfile);
    assert.match(result.sanitizedDockerfile!, /USER node/);
    assert.doesNotMatch(result.sanitizedDockerfile!, /EXPOSE 22/);
  });

  it("BLOCKS a Dockerfile with a secret embedded in a layer", async () => {
    const service = buildService();
    const content = [
      "FROM node:20.11.1-alpine3.19",
      "ARG API_KEY=sk-abcdef1234567890",
      "USER node",
      "CMD [\"node\", \"server.js\"]",
      "",
    ].join("\n");

    const result = await service.evaluate(context(content));

    assert.equal(result.status, ImageSecurityStatus.BLOCKED);
    assert.equal(result.sanitizedDockerfile, null);
  });

  it("BLOCKS a Dockerfile with an unofficial, unrecognised base image", async () => {
    const service = buildService();
    const content = "FROM randomuser/mystery-base:2.0.0\nUSER node\n";

    const result = await service.evaluate(context(content));
    assert.equal(result.status, ImageSecurityStatus.BLOCKED);
  });

  it("applies a stricter policy for HIGH-security projects", async () => {
    const service = buildService();
    // Borderline case: unpinned base + no HEALTHCHECK -> moderate score.
    const content = "FROM node\nUSER node\nCMD [\"node\", \"server.js\"]\n";

    const low = await service.evaluate(context(content, ImagePolicyLevel.LOW));
    const high = await service.evaluate(context(content, ImagePolicyLevel.HIGH));

    const severity: Record<ImageSecurityStatus, number> = {
      [ImageSecurityStatus.PASS]: 0,
      [ImageSecurityStatus.CLEANED]: 1,
      [ImageSecurityStatus.BLOCKED]: 2,
    };
    assert.ok(severity[high.status] >= severity[low.status]);
  });

  it("writes exactly one audit log entry per evaluation", async () => {
    const logger = new InMemoryLogger();
    const service = buildService(logger);

    await service.evaluate(context("FROM node:20.11.1-alpine3.19\nUSER node\nEXPOSE 3000\nHEALTHCHECK CMD true\n"));

    assert.equal(logger.entries.length, 1);
    assert.equal(logger.entries[0].projectId, "project-1");
    assert.equal(logger.entries[0].decision, ImageSecurityStatus.PASS);
  });

  it("always returns a securityReport consistent with the decision", async () => {
    const service = buildService();
    const result = await service.evaluate(context("FROM node\nEXPOSE 22\n"));

    assert.equal(result.securityReport.decision, result.status);
    assert.equal(result.securityReport.riskScore, result.riskScore);
  });
});
