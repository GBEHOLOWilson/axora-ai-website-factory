/**
 * index.ts
 *
 * Public entry point of the image-security module.
 *
 * Downstream code (the Deployment Compatibility Engine orchestrator)
 * should only ever import from this file.
 */

export * from "./types/ImageSecurityTypes";
export * from "./interfaces";

export { DockerfileLintScanner } from "./DockerfileLintScanner";
export { BaseImageScanner } from "./BaseImageScanner";
export { LayerSecretScanner } from "./LayerSecretScanner";
export { ExposedPortScanner } from "./ExposedPortScanner";
export { ImageSecurityPolicy } from "./ImageSecurityPolicy";
export { ImageSecurityLogger } from "./ImageSecurityLogger";
export { ImageSecurityReport } from "./ImageSecurityReport";
export { ImageSecurityService } from "./ImageSecurityService";

import { BaseImageScanner } from "./BaseImageScanner";
import { DockerfileLintScanner } from "./DockerfileLintScanner";
import { ExposedPortScanner } from "./ExposedPortScanner";
import { IImageSecurityService } from "./interfaces";
import { ImageSecurityLogger } from "./ImageSecurityLogger";
import { ImageSecurityPolicy } from "./ImageSecurityPolicy";
import { ImageSecurityReport } from "./ImageSecurityReport";
import { ImageSecurityService } from "./ImageSecurityService";
import { LayerSecretScanner } from "./LayerSecretScanner";

/**
 * Factory that wires the default production implementation together.
 * Composition root for the module — no DI framework needed.
 */
export function createImageSecurityService(): IImageSecurityService {
  return new ImageSecurityService(
    new DockerfileLintScanner(),
    new BaseImageScanner(),
    new LayerSecretScanner(),
    new ExposedPortScanner(),
    new ImageSecurityPolicy(),
    new ImageSecurityLogger(),
    new ImageSecurityReport(),
  );
}
