/**
 * interfaces/index.ts
 *
 * Constructor-injected interfaces throughout, matching Layers 1-5 — no
 * scanner instantiates its own dependencies.
 */

import type {
  DeploymentCompatibilityInput,
  DeploymentCompatibilityResult,
  DeploymentLogEntry,
  DeploymentPolicyConfig,
  DeploymentProject,
  DeploymentViolation,
  ReadinessReport,
  StepResult,
  WayhostOffer,
} from "../types";

export interface INodeVersionScanner {
  scan(project: DeploymentProject, supportedNodeVersions: number[]): StepResult;
}

export interface IEnvironmentVariableScanner {
  scan(project: DeploymentProject): StepResult;
}

export interface IBuildStartScriptScanner {
  scan(project: DeploymentProject): StepResult;
}

export interface IStaticAssetScanner {
  scan(project: DeploymentProject): StepResult;
}

export interface IPortConfigurationScanner {
  scan(project: DeploymentProject, declaredPort: number, wayhostOffer: WayhostOffer): StepResult;
}

export interface IExportModeScanner {
  scan(project: DeploymentProject, wayhostOffer: WayhostOffer): StepResult;
}

export interface IDeploymentPolicy {
  getPolicy(): DeploymentPolicyConfig;
}

export interface IDeploymentLogger {
  log(entry: DeploymentLogEntry): void;
}

export interface IDeploymentReportGenerator {
  generate(
    decision: DeploymentCompatibilityResult["status"],
    readinessScore: number,
    violations: DeploymentViolation[],
    recommendations: string[],
  ): ReadinessReport;
}

export interface IDeploymentCompatibilityService {
  check(input: DeploymentCompatibilityInput): Promise<DeploymentCompatibilityResult>;
}
