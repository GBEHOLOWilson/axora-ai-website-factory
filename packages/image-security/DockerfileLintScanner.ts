/**
 * DockerfileLintScanner.ts
 *
 * Single responsibility: check the Dockerfile against general
 * container hardening best practices that are NOT about the base
 * image identity (BaseImageScanner) and NOT about secrets
 * (LayerSecretScanner):
 *
 *  - a non-root USER must be declared before the container runs
 *  - a build-tool-heavy Dockerfile should use a multi-stage build
 *  - a HEALTHCHECK should be declared
 *  - ADD should not be used where COPY would do (ADD has surprising
 *    remote-fetch and auto-extract behaviour COPY does not)
 */

import { IDockerfileLintScanner } from "./interfaces";
import { DockerfileDto, ImageViolationCategory, ImageViolationDto } from "./types/ImageSecurityTypes";

const BUILD_TOOL_HINT_PATTERN = /npm (run build|ci|install)|yarn (build|install)|tsc\b/i;

export class DockerfileLintScanner implements IDockerfileLintScanner {
  public scan(dockerfile: DockerfileDto): ImageViolationDto[] {
    const lines = this.instructionLines(dockerfile.content);
    const violations: ImageViolationDto[] = [];

    const fromCount = lines.filter((l) => /^FROM\s+/i.test(l)).length;
    const hasUser = lines.some((l) => /^USER\s+\S+/i.test(l));
    const hasHealthcheck = lines.some((l) => /^HEALTHCHECK\b/i.test(l));
    const addLines = lines.filter((l) => /^ADD\s+/i.test(l));
    const looksLikeBuildImage = lines.some((l) => BUILD_TOOL_HINT_PATTERN.test(l));

    if (!hasUser) {
      violations.push({
        category: ImageViolationCategory.ROOT_USER,
        detail: "No USER instruction found — the container will run as root by default.",
        severity: 65,
        cleanable: true, // safe to append a non-root USER instruction before CMD/ENTRYPOINT
        location: "Dockerfile (missing USER)",
      });
    }

    if (fromCount === 1 && looksLikeBuildImage) {
      violations.push({
        category: ImageViolationCategory.MISSING_MULTISTAGE_BUILD,
        detail: "A single-stage build runs build tooling (npm run build/tsc) but ships it in the final image, unnecessarily widening the attack surface.",
        severity: 40,
        cleanable: false, // restructuring into a multi-stage build is a structural rewrite we should not guess
        location: "Dockerfile (single FROM stage)",
      });
    }

    if (!hasHealthcheck) {
      violations.push({
        category: ImageViolationCategory.MISSING_HEALTHCHECK,
        detail: "No HEALTHCHECK instruction found — orchestrators cannot detect a hung/unresponsive container.",
        severity: 20,
        cleanable: true, // a conservative default HEALTHCHECK can always be appended
        location: "Dockerfile (missing HEALTHCHECK)",
      });
    }

    for (const line of addLines) {
      const isRemoteOrArchive = /^ADD\s+(https?:\/\/|\S+\.(tar|tar\.gz|tgz|zip)\b)/i.test(line);
      violations.push({
        category: ImageViolationCategory.ADD_INSTEAD_OF_COPY,
        detail: `"${line.trim()}" uses ADD, which has implicit remote-fetch/auto-extract behaviour; COPY is safer for local files.`,
        severity: 30,
        cleanable: !isRemoteOrArchive, // a local-file ADD can be mechanically rewritten to COPY; a remote fetch needs a reviewed RUN curl step instead
        location: `Dockerfile ("${line.trim()}")`,
      });
    }

    return violations;
  }

  public sanitize(dockerfile: DockerfileDto, violations: ImageViolationDto[]): DockerfileDto {
    let content = dockerfile.content;
    const categories = new Set(violations.filter((v) => v.cleanable).map((v) => v.category));

    if (categories.has(ImageViolationCategory.ADD_INSTEAD_OF_COPY)) {
      content = content.replace(/^ADD(\s+)(?!https?:\/\/)/gim, "COPY$1");
    }

    if (categories.has(ImageViolationCategory.MISSING_HEALTHCHECK)) {
      content = `${content.trimEnd()}\nHEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/health || exit 1\n`;
    }

    if (categories.has(ImageViolationCategory.ROOT_USER)) {
      content = this.insertUserInstruction(content);
    }

    return { content };
  }

  /** Appends `USER node` right before the final CMD/ENTRYPOINT, or at the end if neither is found. */
  private insertUserInstruction(content: string): string {
    const lines = content.split("\n");
    const lastEntrypointIndex = this.lastIndexMatching(lines, /^(CMD|ENTRYPOINT)\b/i);

    if (lastEntrypointIndex === -1) {
      return `${content.trimEnd()}\nUSER node\n`;
    }

    lines.splice(lastEntrypointIndex, 0, "USER node");
    return lines.join("\n");
  }

  private lastIndexMatching(lines: string[], pattern: RegExp): number {
    for (let i = lines.length - 1; i >= 0; i -= 1) {
      if (pattern.test(lines[i])) return i;
    }
    return -1;
  }

  /** Strips comments and blank lines so every scanner works on a clean instruction list. */
  private instructionLines(content: string): string[] {
    return content
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith("#"));
  }
}
