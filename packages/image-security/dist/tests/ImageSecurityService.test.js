"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const BaseImageScanner_1 = require("../BaseImageScanner");
const DockerfileLintScanner_1 = require("../DockerfileLintScanner");
const ExposedPortScanner_1 = require("../ExposedPortScanner");
const ImageSecurityLogger_1 = require("../ImageSecurityLogger");
const ImageSecurityPolicy_1 = require("../ImageSecurityPolicy");
const ImageSecurityReport_1 = require("../ImageSecurityReport");
const ImageSecurityService_1 = require("../ImageSecurityService");
const LayerSecretScanner_1 = require("../LayerSecretScanner");
const ImageSecurityTypes_1 = require("../types/ImageSecurityTypes");
class InMemoryLogger {
    constructor() {
        this.entries = [];
    }
    log(entry) {
        this.entries.push(entry);
    }
}
function buildService(logger = new ImageSecurityLogger_1.ImageSecurityLogger()) {
    return new ImageSecurityService_1.ImageSecurityService(new DockerfileLintScanner_1.DockerfileLintScanner(), new BaseImageScanner_1.BaseImageScanner(), new LayerSecretScanner_1.LayerSecretScanner(), new ExposedPortScanner_1.ExposedPortScanner(), new ImageSecurityPolicy_1.ImageSecurityPolicy(), logger, new ImageSecurityReport_1.ImageSecurityReport());
}
function context(content, policy = ImageSecurityTypes_1.ImagePolicyLevel.MEDIUM) {
    return {
        dockerfile: { content },
        projectId: "project-1",
        projectType: "showcase-website",
        securityPolicy: policy,
    };
}
(0, node_test_1.describe)("ImageSecurityService (integration)", () => {
    (0, node_test_1.it)("PASSes a well-hardened Dockerfile", async () => {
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
        strict_1.default.equal(result.status, ImageSecurityTypes_1.ImageSecurityStatus.PASS);
        strict_1.default.equal(result.violations.length, 0);
    });
    (0, node_test_1.it)("CLEANS a Dockerfile with only mechanically-fixable issues", async () => {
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
        strict_1.default.equal(result.status, ImageSecurityTypes_1.ImageSecurityStatus.CLEANED);
        strict_1.default.ok(result.sanitizedDockerfile);
        strict_1.default.match(result.sanitizedDockerfile, /USER node/);
        strict_1.default.doesNotMatch(result.sanitizedDockerfile, /EXPOSE 22/);
    });
    (0, node_test_1.it)("BLOCKS a Dockerfile with a secret embedded in a layer", async () => {
        const service = buildService();
        const content = [
            "FROM node:20.11.1-alpine3.19",
            "ARG API_KEY=sk-abcdef1234567890",
            "USER node",
            "CMD [\"node\", \"server.js\"]",
            "",
        ].join("\n");
        const result = await service.evaluate(context(content));
        strict_1.default.equal(result.status, ImageSecurityTypes_1.ImageSecurityStatus.BLOCKED);
        strict_1.default.equal(result.sanitizedDockerfile, null);
    });
    (0, node_test_1.it)("BLOCKS a Dockerfile with an unofficial, unrecognised base image", async () => {
        const service = buildService();
        const content = "FROM randomuser/mystery-base:2.0.0\nUSER node\n";
        const result = await service.evaluate(context(content));
        strict_1.default.equal(result.status, ImageSecurityTypes_1.ImageSecurityStatus.BLOCKED);
    });
    (0, node_test_1.it)("applies a stricter policy for HIGH-security projects", async () => {
        const service = buildService();
        // Borderline case: unpinned base + no HEALTHCHECK -> moderate score.
        const content = "FROM node\nUSER node\nCMD [\"node\", \"server.js\"]\n";
        const low = await service.evaluate(context(content, ImageSecurityTypes_1.ImagePolicyLevel.LOW));
        const high = await service.evaluate(context(content, ImageSecurityTypes_1.ImagePolicyLevel.HIGH));
        const severity = {
            [ImageSecurityTypes_1.ImageSecurityStatus.PASS]: 0,
            [ImageSecurityTypes_1.ImageSecurityStatus.CLEANED]: 1,
            [ImageSecurityTypes_1.ImageSecurityStatus.BLOCKED]: 2,
        };
        strict_1.default.ok(severity[high.status] >= severity[low.status]);
    });
    (0, node_test_1.it)("writes exactly one audit log entry per evaluation", async () => {
        const logger = new InMemoryLogger();
        const service = buildService(logger);
        await service.evaluate(context("FROM node:20.11.1-alpine3.19\nUSER node\nEXPOSE 3000\nHEALTHCHECK CMD true\n"));
        strict_1.default.equal(logger.entries.length, 1);
        strict_1.default.equal(logger.entries[0].projectId, "project-1");
        strict_1.default.equal(logger.entries[0].decision, ImageSecurityTypes_1.ImageSecurityStatus.PASS);
    });
    (0, node_test_1.it)("always returns a securityReport consistent with the decision", async () => {
        const service = buildService();
        const result = await service.evaluate(context("FROM node\nEXPOSE 22\n"));
        strict_1.default.equal(result.securityReport.decision, result.status);
        strict_1.default.equal(result.securityReport.riskScore, result.riskScore);
    });
});
