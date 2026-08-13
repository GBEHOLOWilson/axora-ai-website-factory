/**
 * XSSScanner.ts
 *
 * Layer 2 already strips inline <script> tags and event handlers from
 * raw LLM output. This scanner looks for a different, React-specific
 * vector that only appears once code is assembled into real components:
 * `dangerouslySetInnerHTML` fed with a *dynamic* expression (a variable,
 * a prop, a function call, or a template literal with interpolation)
 * rather than a fixed string literal.
 *
 * A literal string is static and was already reviewed as part of the
 * generated markup — flagging it again would just be noise. A dynamic
 * expression means unescaped content could reach the DOM at runtime,
 * which is the actual XSS risk.
 *
 * Implementation note: the expression inside `{{ __html: ... }}` can
 * itself contain braces (e.g. a template literal with `${expr}`), so a
 * single regex capture group is not reliable — it stops at the first
 * `}` it sees. This scanner instead locates the marker with a regex and
 * then walks forward character-by-character, tracking brace depth and
 * skipping over string/template contents, to find the real end of the
 * expression.
 */
import type { IXSSScanner } from "./interfaces";
import type { GeneratedProject, StepResult } from "./types";
export declare class XSSScanner implements IXSSScanner {
    scan(project: GeneratedProject): StepResult;
}
