/**
 * index.ts
 *
 * Public entry point of the Deployment Compatibility Engine (Security
 * Engine — Layer 6). Wires the default dependency graph and exposes a
 * single `createDeploymentCompatibilityService()` factory.
 */
import type { IDeploymentCompatibilityService } from "./interfaces";
export declare function createDeploymentCompatibilityService(): IDeploymentCompatibilityService;
export { BuildStartScriptScanner } from "./BuildStartScriptScanner";
export { DeploymentCompatibilityService } from "./DeploymentCompatibilityService";
export { DeploymentLogger } from "./DeploymentLogger";
export { DeploymentPolicy } from "./DeploymentPolicy";
export { DeploymentReport } from "./DeploymentReport";
export { EnvironmentVariableScanner } from "./EnvironmentVariableScanner";
export { ExportModeScanner } from "./ExportModeScanner";
export { NodeVersionScanner } from "./NodeVersionScanner";
export { PortConfigurationScanner } from "./PortConfigurationScanner";
export { StaticAssetScanner } from "./StaticAssetScanner";
export * from "./types";
export * from "./interfaces";
