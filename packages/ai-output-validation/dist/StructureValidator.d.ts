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
import type { GeneratedProjectOutput, StepResult } from "./types";
export declare class StructureValidator implements IStructureValidator {
    validate(output: GeneratedProjectOutput): StepResult;
}
