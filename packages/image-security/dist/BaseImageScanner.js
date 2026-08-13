"use strict";
/**
 * BaseImageScanner.ts
 *
 * Single responsibility: validate the identity and pinning of every
 * base image referenced in a FROM instruction.
 *
 *  - UNPINNED_BASE_IMAGE: no tag, or the "latest" tag — the exact same
 *    Dockerfile can silently produce a different image tomorrow.
 *  - UNOFFICIAL_BASE_IMAGE: the image is not one of Docker Hub's
 *    Official Images / a small set of well-known verified publishers.
 *    This can never be auto-fixed (we cannot decide which real image
 *    the team intended) — it always requires human review.
 *
 * `FROM <stage> AS <alias>` lines that reference a PREVIOUS build
 * stage (not a registry image) are correctly skipped.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseImageScanner = void 0;
const ImageSecurityTypes_1 = require("./types/ImageSecurityTypes");
const FROM_PATTERN = /^FROM\s+(--platform=\S+\s+)?(\S+)(\s+AS\s+(\S+))?/gim;
const OFFICIAL_IMAGE_NAMES = new Set([
    "node",
    "python",
    "nginx",
    "alpine",
    "debian",
    "ubuntu",
    "postgres",
    "redis",
    "golang",
    "openjdk",
    "amazoncorretto",
    "caddy",
    "httpd",
]);
/** Known-good pinned tags to suggest when a base image is unpinned — illustrative, not exhaustive. */
const SUGGESTED_PINNED_TAG = {
    node: "node:20.11.1-alpine3.19",
    python: "python:3.12.2-slim",
    nginx: "nginx:1.25.4-alpine",
    alpine: "alpine:3.19.1",
};
class BaseImageScanner {
    scan(dockerfile) {
        const violations = [];
        const stageAliases = new Set();
        for (const match of dockerfile.content.matchAll(FROM_PATTERN)) {
            const image = match[2];
            const alias = match[4];
            if (stageAliases.has(image)) {
                continue; // this FROM builds on a previous stage, not a registry image
            }
            if (alias)
                stageAliases.add(alias);
            violations.push(...this.checkImageReference(image, match[0]));
        }
        return violations;
    }
    sanitize(dockerfile, violations) {
        const pinnable = violations.filter((v) => v.category === ImageSecurityTypes_1.ImageViolationCategory.UNPINNED_BASE_IMAGE && v.cleanable);
        if (pinnable.length === 0)
            return dockerfile;
        // Scoped to FROM lines only — a naive whole-content regex would also
        // rewrite any other occurrence of the image name, e.g. inside a
        // CMD ["node", ...] array. Caught by BaseImageScanner.test.ts.
        const lines = dockerfile.content.split("\n").map((line) => {
            const fromMatch = line.match(/^(FROM\s+(?:--platform=\S+\s+)?)(\S+)(\s+AS\s+\S+)?\s*$/i);
            if (!fromMatch)
                return line;
            const [, prefix, image, asClause = ""] = fromMatch;
            const [namePart] = image.split(":");
            const imageName = namePart.includes("/") ? namePart.split("/").pop() : namePart;
            const suggestion = pinnable.some((v) => v.location === imageName) && SUGGESTED_PINNED_TAG[imageName];
            return suggestion ? `${prefix}${suggestion}${asClause}` : line;
        });
        return { content: lines.join("\n") };
    }
    checkImageReference(image, rawLine) {
        const violations = [];
        const [namePart, tag] = image.split(":");
        const imageName = namePart.includes("/") ? namePart.split("/").pop() : namePart;
        const isPinned = Boolean(tag) && tag !== "latest";
        if (!isPinned) {
            const hasSuggestion = imageName in SUGGESTED_PINNED_TAG;
            violations.push({
                category: ImageSecurityTypes_1.ImageViolationCategory.UNPINNED_BASE_IMAGE,
                detail: `Base image "${image}" has no pinned version tag (or uses "latest") — builds are not reproducible.`,
                severity: 55,
                cleanable: hasSuggestion, // only rewrite when we have a vetted pinned tag to suggest
                location: imageName,
            });
        }
        const isOfficial = OFFICIAL_IMAGE_NAMES.has(imageName) && !namePart.includes("/");
        if (!isOfficial) {
            violations.push({
                category: ImageSecurityTypes_1.ImageViolationCategory.UNOFFICIAL_BASE_IMAGE,
                detail: `Base image "${image}" (from "${rawLine.trim()}") is not a recognised Docker Official Image and requires manual review before use.`,
                severity: 75,
                cleanable: false, // we can never safely guess a replacement publisher/image
                location: imageName,
            });
        }
        return violations;
    }
}
exports.BaseImageScanner = BaseImageScanner;
