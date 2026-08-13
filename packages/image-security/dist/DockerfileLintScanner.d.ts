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
import { DockerfileDto, ImageViolationDto } from "./types/ImageSecurityTypes";
export declare class DockerfileLintScanner implements IDockerfileLintScanner {
    scan(dockerfile: DockerfileDto): ImageViolationDto[];
    sanitize(dockerfile: DockerfileDto, violations: ImageViolationDto[]): DockerfileDto;
    /** Appends `USER node` right before the final CMD/ENTRYPOINT, or at the end if neither is found. */
    private insertUserInstruction;
    private lastIndexMatching;
    /** Strips comments and blank lines so every scanner works on a clean instruction list. */
    private instructionLines;
}
