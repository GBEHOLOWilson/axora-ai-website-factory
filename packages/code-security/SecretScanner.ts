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
import type { CodeViolation, GeneratedFile, GeneratedProject, StepResult } from "./types";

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

function scanFile(file: GeneratedFile): { violations: CodeViolation[]; content: string } {
  const violations: CodeViolation[] = [];
  let content = file.content;

  for (const pattern of SECRET_PATTERNS) {
    pattern.regex.lastIndex = 0;
    if (pattern.regex.test(content)) {
      pattern.regex.lastIndex = 0;
      content = content.replace(pattern.regex, "[REDACTED_BY_CODE_SECURITY]");
      violations.push({
        category: "HARDCODED_SECRET",
        severity: "HIGH",
        detail: `Hardcoded secret matching pattern "${pattern.name}" redacted from the assembled project.`,
        location: file.path,
        cleanable: true,
      });
    }
    pattern.regex.lastIndex = 0;
  }

  return { violations, content };
}

export class SecretScanner implements ICodeSecretScanner {
  scan(project: GeneratedProject): StepResult {
    const violations: CodeViolation[] = [];
    const cleanedFiles: GeneratedFile[] = project.files.map((file) => {
      const result = scanFile(file);
      violations.push(...result.violations);
      return { path: file.path, content: result.content };
    });

    return { violations, project: { files: cleanedFiles } };
  }
}
