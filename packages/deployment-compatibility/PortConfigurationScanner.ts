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
import type { DeploymentPolicyConfig, DeploymentProject, DeploymentViolation, GeneratedFile, StepResult, WayhostOffer } from "./types";

export class PortConfigurationScanner implements IPortConfigurationScanner {
  constructor(private readonly policy: DeploymentPolicyConfig) {}

  scan(project: DeploymentProject, declaredPort: number, wayhostOffer: WayhostOffer): StepResult {
    const expectedPort = this.policy.expectedPortByOffer[wayhostOffer];

    if (expectedPort === null || expectedPort === declaredPort) {
      return { violations: [], project };
    }

    const listenRe = new RegExp(`(\\.listen\\(\\s*)${declaredPort}\\b`, "g");
    let touchedAnyFile = false;
    const updatedFiles: GeneratedFile[] = project.files.map((file) => {
      if (!listenRe.test(file.content)) {
        listenRe.lastIndex = 0;
        return file;
      }
      listenRe.lastIndex = 0;
      touchedAnyFile = true;
      return { path: file.path, content: file.content.replace(listenRe, `$1${expectedPort}`) };
    });

    const violation: DeploymentViolation = {
      category: "PORT_MISMATCH",
      severity: "MEDIUM",
      detail: `App is configured to listen on ${declaredPort}, but the "${wayhostOffer}" offer routes traffic to ${expectedPort}. Port ${touchedAnyFile ? "rewritten automatically" : "could not be located in source — update it manually"}.`,
      location: "server listen configuration",
      fixable: touchedAnyFile,
    };

    return { violations: [violation], project: { ...project, files: updatedFiles } };
  }
}
