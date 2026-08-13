/**
 * LayerSecretScanner.ts
 *
 * Single responsibility: detect secrets that would become permanently
 * embedded in a Docker image's layer history via ARG, ENV or COPY —
 * the classic blind spot that .gitignore/.dockerignore do NOT protect
 * against: even a value removed in a later instruction remains
 * inspectable via `docker history` on the built image.
 *
 * By design, findings here are never `cleanable`: per the layer's
 * decision table, a secret found in a layer instruction always forces
 * BLOCKED. Silently "fixing" a Dockerfile that embeds credentials
 * would hide a mistake that needs a human to rotate the secret and
 * redesign how it's injected (build secrets / runtime env / a
 * secrets manager) — not a mechanical text edit.
 */
import { ILayerSecretScanner } from "./interfaces";
import { DockerfileDto, ImageViolationDto } from "./types/ImageSecurityTypes";
export declare class LayerSecretScanner implements ILayerSecretScanner {
    scan(dockerfile: DockerfileDto): ImageViolationDto[];
    private scanArgsAndEnv;
    private scanEnvFileCopies;
}
