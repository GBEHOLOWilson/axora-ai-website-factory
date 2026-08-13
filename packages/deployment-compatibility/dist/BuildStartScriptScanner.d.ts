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
import type { DeploymentProject, StepResult } from "./types";
export declare class BuildStartScriptScanner implements IBuildStartScriptScanner {
    scan(project: DeploymentProject): StepResult;
}
