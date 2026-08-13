/**
 * index.ts
 *
 * Public entry point of the Deployment Compatibility Engine (Security
 * Engine — Layer 6). Wires the default dependency graph and exposes a
 * single `createDeploymentCompatibilityService()` factory.
 */

import { BuildStartScriptScanner } from "./BuildStartScriptScanner";
import { DeploymentLogger } from "./DeploymentLogger";
import { DeploymentPolicy } from "./DeploymentPolicy";
import { DeploymentReport } from "./DeploymentReport";
import { DeploymentCompatibilityService } from "./DeploymentCompatibilityService";
import { EnvironmentVariableScanner } from "./EnvironmentVariableScanner";
import { ExportModeScanner } from "./ExportModeScanner";
import { NodeVersionScanner } from "./NodeVersionScanner";
import { PortConfigurationScanner } from "./PortConfigurationScanner";
import { StaticAssetScanner } from "./StaticAssetScanner";
import type { IDeploymentCompatibilityService } from "./interfaces";

export function createDeploymentCompatibilityService(): IDeploymentCompatibilityService {
  const policy = new DeploymentPolicy();
  const policyConfig = policy.getPolicy();

  return new DeploymentCompatibilityService(
    new NodeVersionScanner(),
    new EnvironmentVariableScanner(),
    new BuildStartScriptScanner(),
    new StaticAssetScanner(),
    new PortConfigurationScanner(policyConfig),
    new ExportModeScanner(),
    new DeploymentLogger(),
    new DeploymentReport(),
  );
}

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
