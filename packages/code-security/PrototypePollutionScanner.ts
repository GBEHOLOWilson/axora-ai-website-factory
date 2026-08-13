/**
 * PrototypePollutionScanner.ts
 *
 * Detects the classic pattern that lets an attacker set `__proto__` or
 * `constructor.prototype` on a shared object: merging a request-derived
 * object directly into another one (`Object.assign(target, req.body)`,
 * `_.merge(target, req.body)`) or assigning through a request-controlled
 * dynamic key (`obj[req.body.key] = ...`), with no key allowlist/schema
 * validation in between.
 *
 * Not auto-cleanable: the fix is a deliberate design choice (a schema
 * validator, an explicit key allowlist, or `Object.create(null)`), not a
 * mechanical text substitution.
 */

import type { IPrototypePollutionScanner } from "./interfaces";
import type { CodeViolation, GeneratedFile, GeneratedProject, StepResult } from "./types";

const UNSAFE_MERGE_RE = /\b(?:Object\.assign|_\.merge|merge)\s*\(\s*[^,]+,\s*(req\.(?:body|query|params))\b/g;
const DYNAMIC_KEY_ASSIGNMENT_RE = /\[\s*(req\.(?:body|query|params))[^\]]*\]\s*=/g;

function scanFile(file: GeneratedFile): CodeViolation[] {
  const violations: CodeViolation[] = [];
  const content = file.content;

  UNSAFE_MERGE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = UNSAFE_MERGE_RE.exec(content)) !== null) {
    violations.push({
      category: "PROTOTYPE_POLLUTION",
      severity: "MEDIUM",
      detail: `Request data ("${match[1]}") merged directly into an object without an explicit key allowlist — risk of prototype pollution.`,
      location: file.path,
      cleanable: false,
    });
  }
  UNSAFE_MERGE_RE.lastIndex = 0;

  DYNAMIC_KEY_ASSIGNMENT_RE.lastIndex = 0;
  while ((match = DYNAMIC_KEY_ASSIGNMENT_RE.exec(content)) !== null) {
    violations.push({
      category: "PROTOTYPE_POLLUTION",
      severity: "MEDIUM",
      detail: `Dynamic property assignment using a request-controlled key ("${match[1]}") — validate against an allowlist before assigning.`,
      location: file.path,
      cleanable: false,
    });
  }
  DYNAMIC_KEY_ASSIGNMENT_RE.lastIndex = 0;

  return violations;
}

export class PrototypePollutionScanner implements IPrototypePollutionScanner {
  scan(project: GeneratedProject): StepResult {
    const violations: CodeViolation[] = [];
    for (const file of project.files) {
      violations.push(...scanFile(file));
    }
    return { violations, project };
  }
}
