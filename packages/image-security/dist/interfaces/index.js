"use strict";
/**
 * interfaces/index.ts
 *
 * Contracts for every component of the Image Security module. Every
 * collaborator is consumed through its interface, never through a
 * concrete class — keeps ImageSecurityService fully unit-testable.
 *
 * Only scanners that can safely rewrite the Dockerfile expose
 * `sanitize()` (DockerfileLintScanner, BaseImageScanner,
 * ExposedPortScanner). LayerSecretScanner deliberately does not: per
 * the layer's decision table, a secret found in a layer instruction
 * always forces BLOCKED, never CLEANED — see LayerSecretScanner.ts.
 */
Object.defineProperty(exports, "__esModule", { value: true });
