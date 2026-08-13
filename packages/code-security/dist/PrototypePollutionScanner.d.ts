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
import type { GeneratedProject, StepResult } from "./types";
export declare class PrototypePollutionScanner implements IPrototypePollutionScanner {
    scan(project: GeneratedProject): StepResult;
}
