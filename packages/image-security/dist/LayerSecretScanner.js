"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.LayerSecretScanner = void 0;
const ImageSecurityTypes_1 = require("./types/ImageSecurityTypes");
const SECRET_NAME_HINT = /(KEY|SECRET|TOKEN|PASSWORD|PRIVATE|CREDENTIAL|PASSWD)/i;
const ARG_OR_ENV_PATTERN = /^(ARG|ENV)\s+([A-Za-z0-9_]+)\s*=?\s*(.*)$/gim;
const COPY_ENV_FILE_PATTERN = /^COPY\s+(\S*\.env\S*|\*\.env)\s+/gim;
class LayerSecretScanner {
    scan(dockerfile) {
        return [...this.scanArgsAndEnv(dockerfile.content), ...this.scanEnvFileCopies(dockerfile.content)];
    }
    scanArgsAndEnv(content) {
        const violations = [];
        for (const match of content.matchAll(ARG_OR_ENV_PATTERN)) {
            const [, instruction, name, value] = match;
            if (!SECRET_NAME_HINT.test(name))
                continue;
            violations.push({
                category: ImageSecurityTypes_1.ImageViolationCategory.SECRET_IN_LAYER,
                detail: value.trim().length > 0
                    ? `${instruction} ${name}=<value> embeds a secret-looking value directly into the image's layer history.`
                    : `${instruction} ${name} declares a secret-looking variable — its value (passed at build time) will still be recoverable via "docker history".`,
                severity: 90,
                cleanable: false,
                location: `Dockerfile ("${instruction} ${name}")`,
            });
        }
        return violations;
    }
    scanEnvFileCopies(content) {
        const violations = [];
        for (const match of content.matchAll(COPY_ENV_FILE_PATTERN)) {
            violations.push({
                category: ImageSecurityTypes_1.ImageViolationCategory.SECRET_IN_LAYER,
                detail: `"${match[0].trim()}" copies an env file into the image; its contents remain recoverable from the image layers even if deleted in a later instruction.`,
                severity: 90,
                cleanable: false,
                location: `Dockerfile ("${match[0].trim()}")`,
            });
        }
        return violations;
    }
}
exports.LayerSecretScanner = LayerSecretScanner;
