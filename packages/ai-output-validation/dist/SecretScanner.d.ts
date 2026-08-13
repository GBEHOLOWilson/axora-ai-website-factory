/**
 * SecretScanner.ts
 *
 * Reuses the same pattern-matching philosophy as Layer 1's secret
 * detection (PromptRules), applied here to generated *output* rather
 * than user *input*. An LLM will sometimes fabricate a "realistic"
 * looking API key or token as a placeholder — those must never survive
 * into a project a user then deploys publicly.
 *
 * Unlike EVAL_USAGE, secrets are always cleanable: redacting a string
 * literal cannot break application logic, it can only remove a value the
 * developer must supply themselves via environment variables anyway.
 */
import type { ISecretScanner } from "./interfaces";
import type { GeneratedProjectOutput, StepResult } from "./types";
export declare class SecretScanner implements ISecretScanner {
    scan(output: GeneratedProjectOutput): StepResult;
}
