"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchemaValidator = exports.DEFAULT_PROJECT_SCHEMA = void 0;
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function validateFile(value, index, errors) {
    if (!isRecord(value)) {
        errors.push(`files[${index}] must be an object.`);
        return false;
    }
    if (typeof value["path"] !== "string" || value["path"].trim().length === 0) {
        errors.push(`files[${index}].path must be a non-empty string.`);
    }
    if (typeof value["content"] !== "string") {
        errors.push(`files[${index}].content must be a string.`);
    }
    return errors.length === 0;
}
/** Default schema: the standard "generated website project" shape. */
exports.DEFAULT_PROJECT_SCHEMA = {
    name: "GeneratedProjectOutput",
    validate(value) {
        const errors = [];
        if (!isRecord(value)) {
            return ["Root output must be a JSON object."];
        }
        if (!Array.isArray(value["files"])) {
            errors.push("`files` must be an array.");
        }
        else {
            value["files"].forEach((f, i) => validateFile(f, i, errors));
        }
        if (value["dependencies"] !== undefined && !Array.isArray(value["dependencies"])) {
            errors.push("`dependencies` must be an array of strings when present.");
        }
        else if (Array.isArray(value["dependencies"])) {
            value["dependencies"].forEach((d, i) => {
                if (typeof d !== "string") {
                    errors.push(`dependencies[${i}] must be a string.`);
                }
            });
        }
        if (value["meta"] !== undefined && !isRecord(value["meta"])) {
            errors.push("`meta` must be an object when present.");
        }
        return errors;
    },
};
class SchemaValidator {
    validate(rawOutput, schema = exports.DEFAULT_PROJECT_SCHEMA) {
        // The LLM may return a JSON string rather than an already-parsed value.
        let candidate = rawOutput;
        if (typeof rawOutput === "string") {
            try {
                candidate = JSON.parse(rawOutput);
            }
            catch {
                return { valid: false, errors: [`Output is not valid JSON (schema: ${schema.name}).`] };
            }
        }
        const errors = schema.validate(candidate);
        if (errors.length > 0) {
            return { valid: false, errors };
        }
        const value = candidate;
        return {
            valid: true,
            value: {
                files: value["files"] ?? [],
                dependencies: value["dependencies"] ?? [],
                ...(value["meta"] !== undefined ? { meta: value["meta"] } : {}),
            },
        };
    }
}
exports.SchemaValidator = SchemaValidator;
