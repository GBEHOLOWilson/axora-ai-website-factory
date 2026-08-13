/**
 * SchemaValidator.ts
 *
 * First gate of the pipeline: is `rawOutput` even shaped the way the
 * Project Builder expects? Implemented without an external validation
 * library (no network access to install one in this environment) — the
 * default schema below covers the standard "generated project" shape.
 * Callers can pass a stricter `OutputSchema` per generation step (e.g.
 * validating a single section instead of a full project) without this
 * file changing at all.
 */
import type { ISchemaValidator } from "./interfaces";
import type { GeneratedProjectOutput, OutputSchema } from "./types";
/** Default schema: the standard "generated website project" shape. */
export declare const DEFAULT_PROJECT_SCHEMA: OutputSchema;
export declare class SchemaValidator implements ISchemaValidator {
    validate(rawOutput: unknown, schema?: OutputSchema): {
        valid: true;
        value: GeneratedProjectOutput;
    } | {
        valid: false;
        errors: string[];
    };
}
