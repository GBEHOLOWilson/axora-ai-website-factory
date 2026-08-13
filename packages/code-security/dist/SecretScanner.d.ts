/**
 * SecretScanner.ts
 *
 * Layer 2 already scans the raw LLM output for hardcoded secrets. This
 * is a deliberate second pass over the *assembled* project: a Project
 * Builder template can reintroduce a forgotten default value (a sample
 * API key left in a boilerplate config file, for instance) that never
 * went through Layer 2 at all, because it didn't come from the model —
 * it came from our own template. Defense in depth, not redundancy.
 */
import type { ICodeSecretScanner } from "./interfaces";
import type { GeneratedProject, StepResult } from "./types";
export declare class SecretScanner implements ICodeSecretScanner {
    scan(project: GeneratedProject): StepResult;
}
