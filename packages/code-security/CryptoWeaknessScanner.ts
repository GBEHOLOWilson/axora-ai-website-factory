/**
 * CryptoWeaknessScanner.ts
 *
 * Flags two common, easy-to-miss mistakes:
 *  - `Math.random()` used where a security-sensitive value (token,
 *    session id, password reset code...) is being generated. It is not
 *    cryptographically secure and is predictable.
 *  - MD5/SHA1 used via `crypto.createHash()`, both broken for security
 *    purposes (collision-prone; unsuitable for passwords or signatures).
 *
 * Neither is auto-cleanable here: swapping the algorithm or generator
 * is a deliberate choice with API implications (e.g. `crypto.randomUUID()`
 * vs `crypto.randomBytes()` have different call sites), so this scanner
 * flags and recommends rather than silently rewriting code.
 */

import type { ICryptoWeaknessScanner } from "./interfaces";
import type { CodeViolation, GeneratedFile, GeneratedProject, StepResult } from "./types";

const SENSITIVE_CONTEXT_RE = /token|session|password|secret|apikey|api_key|resetcode|reset_code|auth/i;
const WEAK_HASH_RE = /createHash\(\s*["'](md5|sha1)["']\s*\)/gi;

function scanFile(file: GeneratedFile): CodeViolation[] {
  const violations: CodeViolation[] = [];
  const lines = file.content.split("\n");

  lines.forEach((line, index) => {
    if (line.includes("Math.random()") && SENSITIVE_CONTEXT_RE.test(line)) {
      violations.push({
        category: "WEAK_RANDOM",
        severity: "HIGH",
        detail: `Math.random() used in a security-sensitive context at line ${index + 1} — not cryptographically secure. Use crypto.randomUUID() or crypto.randomBytes() instead.`,
        location: `${file.path}:${index + 1}`,
        cleanable: false,
      });
    }
  });

  WEAK_HASH_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = WEAK_HASH_RE.exec(file.content)) !== null) {
    violations.push({
      category: "WEAK_HASH",
      severity: "HIGH",
      detail: `Weak hash algorithm "${(match[1] ?? "").toUpperCase()}" detected — use SHA-256 or better (and a dedicated password hashing function such as bcrypt/argon2 for credentials).`,
      location: file.path,
      cleanable: false,
    });
  }
  WEAK_HASH_RE.lastIndex = 0;

  return violations;
}

export class CryptoWeaknessScanner implements ICryptoWeaknessScanner {
  scan(project: GeneratedProject): StepResult {
    const violations: CodeViolation[] = [];
    for (const file of project.files) {
      violations.push(...scanFile(file));
    }
    return { violations, project };
  }
}
