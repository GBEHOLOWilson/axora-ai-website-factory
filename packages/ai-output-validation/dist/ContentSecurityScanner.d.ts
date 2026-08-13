/**
 * ContentSecurityScanner.ts
 *
 * Scans every generated file's textual content for dangerous HTML/JS
 * patterns an LLM can hallucinate into otherwise-legitimate markup:
 * inline <script> tags, inline event handlers, eval()/Function()
 * usage, unsandboxed iframes, and accidental leakage of system-prompt
 * fragments.
 *
 * Philosophy (per the module's spec): when a dangerous fragment can be
 * isolated and stripped without corrupting the surrounding legitimate
 * markup, clean it and keep going. When it cannot (e.g. eval() woven
 * into real application logic), flag it as non-cleanable so the
 * orchestrator blocks instead of shipping half-repaired code.
 */
import type { IContentSecurityScanner } from "./interfaces";
import type { GeneratedProjectOutput, StepResult } from "./types";
export declare class ContentSecurityScanner implements IContentSecurityScanner {
    scan(output: GeneratedProjectOutput): StepResult;
}
