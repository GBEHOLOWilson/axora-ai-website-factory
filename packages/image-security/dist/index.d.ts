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
import { IImageSecurityService } from "./interfaces";
/**
 * Factory that wires the default production implementation together.
 * Composition root for the module — no DI framework needed.
 */
export declare function createImageSecurityService(): IImageSecurityService;
