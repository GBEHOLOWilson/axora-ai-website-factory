/**
 * OutputSizeGuard.ts
 *
 * Guards against disproportionate generation: an LLM entering a
 * degenerate loop (or a malicious prompt that slipped through Layer 1)
 * could produce an enormous payload, driving up API cost and risking an
 * application-level denial of service downstream. This is a fast,
 * cheap check that runs before the more expensive content scans.
 */
import type { IOutputSizeGuard } from "./interfaces";
import type { GeneratedProjectOutput, PolicyConfig, StepResult } from "./types";
export declare class OutputSizeGuard implements IOutputSizeGuard {
    private readonly policy;
    constructor(policy: PolicyConfig);
    check(output: GeneratedProjectOutput): StepResult;
}
