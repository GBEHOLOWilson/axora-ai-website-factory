/**
 * InjectionScanner.ts
 *
 * Detects the classic "untrusted data reaches a dangerous sink"
 * pattern in three forms: SQL built by concatenation/interpolation,
 * OS commands built the same way, and filesystem paths built from
 * request-derived variables without going through validation. These
 * are heuristic, regex-based checks appropriate for a hackathon-scale
 * SAST pass — a production Semgrep/CodeQL ruleset would do proper
 * data-flow analysis instead.
 */
import type { IInjectionScanner } from "./interfaces";
import type { GeneratedProject, StepResult } from "./types";
export declare class InjectionScanner implements IInjectionScanner {
    scan(project: GeneratedProject): StepResult;
}
