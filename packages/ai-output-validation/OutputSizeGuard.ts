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
import type { GeneratedProjectOutput, PolicyConfig, StepResult, Violation } from "./types";

export class OutputSizeGuard implements IOutputSizeGuard {
  constructor(private readonly policy: PolicyConfig) {}

  check(output: GeneratedProjectOutput): StepResult {
    const sizeBytes = Buffer.byteLength(JSON.stringify(output), "utf8");
    const violations: Violation[] = [];

    if (sizeBytes > this.policy.maxOutputSizeBytes) {
      violations.push({
        category: "OVERSIZED_OUTPUT",
        severity: "HIGH",
        detail: `Generated output is ${sizeBytes} bytes, exceeding the ${this.policy.maxOutputSizeBytes} byte limit for policy level "${this.policy.level}".`,
        location: "output",
        // Truncating generated code would produce broken files, so this
        // is never auto-cleaned — it forces a BLOCKED decision instead.
        cleanable: false,
      });
    }

    return { violations, output };
  }
}
