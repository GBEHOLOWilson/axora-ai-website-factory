/**
 * DeploymentPolicy.ts
 *
 * Encodes what each Wayhost offer expects, rather than scattering that
 * knowledge across scanners. A "static" offer serves prebuilt files and
 * runs no long-lived process (no port to check); "ssr" and "container"
 * offers front a real Node process on a fixed port.
 */

import type { IDeploymentPolicy } from "./interfaces";
import type { DeploymentPolicyConfig } from "./types";

const POLICY: DeploymentPolicyConfig = {
  expectedPortByOffer: {
    static: null,
    ssr: 3000,
    container: 3000,
  },
};

export class DeploymentPolicy implements IDeploymentPolicy {
  getPolicy(): DeploymentPolicyConfig {
    return POLICY;
  }
}
