/**
 * StructureValidator.ts
 *
 * An LLM can generate a component that imports "./Footer" while never
 * actually generating Footer.tsx. The build would only fail once a user
 * (or Wayhost) tries to compile it — this validator catches that earlier,
 * against the file list that was actually produced.
 *
 * Only *local* relative imports are checked (./, ../) — package imports
 * are DependencyGuard's job, not this file's.
 */

import type { IStructureValidator } from "./interfaces";
import type { GeneratedProjectOutput, StepResult, Violation } from "./types";

const RELATIVE_IMPORT_RE = /(?:import[^'"]+from\s+|require\()\s*["'](\.[^"']+)["']/g;

function resolveRelative(fromPath: string, relativeImport: string): string {
  const fromDir = fromPath.split("/").slice(0, -1);
  const parts = relativeImport.split("/");
  for (const part of parts) {
    if (part === "." || part === "") continue;
    if (part === "..") {
      fromDir.pop();
    } else {
      fromDir.push(part);
    }
  }
  return fromDir.join("/");
}

function stripKnownExtensions(path: string): string {
  return path.replace(/\.(tsx|ts|jsx|js|css)$/i, "");
}

export class StructureValidator implements IStructureValidator {
  validate(output: GeneratedProjectOutput): StepResult {
    const violations: Violation[] = [];
    const knownPaths = new Set(output.files.map((f) => stripKnownExtensions(f.path)));

    for (const file of output.files) {
      const matches = file.content.matchAll(RELATIVE_IMPORT_RE);
      for (const match of matches) {
        const importPath = match[1];
        if (!importPath) continue;
        const resolved = stripKnownExtensions(resolveRelative(file.path, importPath));
        if (!knownPaths.has(resolved)) {
          violations.push({
            category: "BROKEN_FILE_REFERENCE",
            severity: "MEDIUM",
            detail: `"${file.path}" imports "${importPath}", which does not match any generated file.`,
            location: file.path,
            // Cannot be auto-repaired: we don't know what the missing
            // file should contain. Flag for RETRY/manual review instead.
            cleanable: false,
          });
        }
      }
    }

    return { violations, output };
  }
}
