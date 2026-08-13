/**
 * EnvironmentVariableScanner.ts
 *
 * Collects every `process.env.X` read across the project, then checks
 * each name against what's actually declared — in a `.env*` file, or in
 * a docker-compose `environment:` block. A variable read but never
 * declared anywhere will be `undefined` at runtime, which is exactly the
 * kind of failure that only shows up after deployment, not during local
 * development where a developer's own shell often has it set.
 *
 * Fixable: a missing variable gets a placeholder appended to a `.env`
 * file in the sanitized project, flagged for the user to fill in — this
 * unblocks the build without inventing a real secret value.
 */
import type { IEnvironmentVariableScanner } from "./interfaces";
import type { DeploymentProject, StepResult } from "./types";
export declare class EnvironmentVariableScanner implements IEnvironmentVariableScanner {
    scan(project: DeploymentProject): StepResult;
}
