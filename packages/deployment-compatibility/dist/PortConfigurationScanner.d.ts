/**
 * PortConfigurationScanner.ts
 *
 * Wayhost routes traffic to a fixed port per offer (see
 * DeploymentPolicy.ts). If the app listens on a different port, routing
 * simply fails — nothing crashes, requests just never arrive. Fixable:
 * rewriting a `.listen(port)` call to the expected port is a safe,
 * mechanical change with no logic implications.
 *
 * A "static" offer serves prebuilt files with no long-lived server, so
 * there is no port to check — this scanner is a no-op for that offer.
 */
import type { IPortConfigurationScanner } from "./interfaces";
import type { DeploymentPolicyConfig, DeploymentProject, StepResult, WayhostOffer } from "./types";
export declare class PortConfigurationScanner implements IPortConfigurationScanner {
    private readonly policy;
    constructor(policy: DeploymentPolicyConfig);
    scan(project: DeploymentProject, declaredPort: number, wayhostOffer: WayhostOffer): StepResult;
}
