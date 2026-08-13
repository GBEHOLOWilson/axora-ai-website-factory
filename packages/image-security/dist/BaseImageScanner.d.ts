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
import { IBaseImageScanner } from "./interfaces";
import { DockerfileDto, ImageViolationDto } from "./types/ImageSecurityTypes";
export declare class BaseImageScanner implements IBaseImageScanner {
    scan(dockerfile: DockerfileDto): ImageViolationDto[];
    sanitize(dockerfile: DockerfileDto, violations: ImageViolationDto[]): DockerfileDto;
    private checkImageReference;
}
