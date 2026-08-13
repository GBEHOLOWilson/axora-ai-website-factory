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
import type { GeneratedFile, GeneratedProjectOutput, StepResult, Violation } from "./types";

interface SecretPattern {
  name: string;
  regex: RegExp;
}

const SECRET_PATTERNS: SecretPattern[] = [
  { name: "AWS Access Key", regex: /AKIA[0-9A-Z]{16}/g },
  { name: "Generic API key/secret assignment", regex: /(api[_-]?key|secret|token|password)\s*[:=]\s*["'][A-Za-z0-9\-_./+]{16,}["']/gi },
  { name: "Bearer token", regex: /Bearer\s+[A-Za-z0-9\-_.]{20,}/g },
  { name: "Private key block", regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g },
  { name: "Stripe-style secret key", regex: /sk_(live|test)_[A-Za-z0-9]{16,}/g },
];

function scanFile(file: GeneratedFile): { violations: Violation[]; content: string } {
  const violations: Violation[] = [];
  let content = file.content;

  for (const pattern of SECRET_PATTERNS) {
    if (pattern.regex.test(content)) {
      content = content.replace(pattern.regex, "[REDACTED_BY_AI_OUTPUT_VALIDATION]");
      violations.push({
        category: "HARDCODED_SECRET",
        severity: "HIGH",
        detail: `Hardcoded secret matching pattern "${pattern.name}" redacted.`,
        location: file.path,
        cleanable: true,
      });
    }
    // Reset regex state (patterns use the global flag and RegExp.test is stateful).
    pattern.regex.lastIndex = 0;
  }

  return { violations, content };
}

export class SecretScanner implements ISecretScanner {
  scan(output: GeneratedProjectOutput): StepResult {
    const violations: Violation[] = [];
    const cleanedFiles: GeneratedFile[] = output.files.map((file) => {
      const result = scanFile(file);
      violations.push(...result.violations);
      return { path: file.path, content: result.content };
    });

    return {
      violations,
      output: { ...output, files: cleanedFiles },
    };
  }
}
