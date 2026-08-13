/**
 * BuildStartScriptScanner.ts
 *
 * Wayhost's deployment pipeline runs `npm run build` then `npm run
 * start` (or the container equivalent) — if either script is missing or
 * empty, deployment fails immediately with no useful error until it
 * does. Not auto-fixable: inventing a plausible-looking build/start
 * command risks masking a real project misconfiguration rather than
 * fixing it.
 */

import type { IBuildStartScriptScanner } from "./interfaces";
import type { DeploymentProject, DeploymentViolation, StepResult } from "./types";

function isMissingOrEmpty(script: string | undefined): boolean {
  return script === undefined || script.trim().length === 0;
}

export class BuildStartScriptScanner implements IBuildStartScriptScanner {
  scan(project: DeploymentProject): StepResult {
    const violations: DeploymentViolation[] = [];
    const scripts = project.packageJson.scripts ?? {};

    if (isMissingOrEmpty(scripts["build"])) {
      violations.push({
        category: "MISSING_BUILD_SCRIPT",
        severity: "HIGH",
        detail: 'package.json#scripts.build is missing or empty — Wayhost cannot build the project.',
        location: "package.json#scripts.build",
        fixable: false,
      });
    }

    if (isMissingOrEmpty(scripts["start"])) {
      violations.push({
        category: "MISSING_START_SCRIPT",
        severity: "HIGH",
        detail: 'package.json#scripts.start is missing or empty — Wayhost cannot start the built project.',
        location: "package.json#scripts.start",
        fixable: false,
      });
    }

    return { violations, project };
  }
}
