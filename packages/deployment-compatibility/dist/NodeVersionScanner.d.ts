/**
 * NodeVersionScanner.ts
 *
 * Reads `package.json#engines.node` and checks its major version against
 * the list Wayhost's runtime currently supports. Not auto-fixable:
 * silently rewriting the declared engine could mask a real
 * incompatibility (a dependency that genuinely requires a newer Node
 * feature) rather than fix it.
 */
import type { INodeVersionScanner } from "./interfaces";
import type { DeploymentProject, StepResult } from "./types";
export declare class NodeVersionScanner implements INodeVersionScanner {
    scan(project: DeploymentProject, supportedNodeVersions: number[]): StepResult;
}
