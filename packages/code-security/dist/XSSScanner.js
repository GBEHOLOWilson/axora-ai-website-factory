"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.XSSScanner = void 0;
const MARKER_RE = /dangerouslySetInnerHTML\s*=\s*\{\{\s*__html\s*:\s*/g;
/** A plain quoted string/template with no interpolation, e.g. "<b>ok</b>" or `static`. */
function isStaticStringLiteral(expr) {
    const trimmed = expr.trim();
    return /^"(?:[^"\\]|\\.)*"$/.test(trimmed) || /^'(?:[^'\\]|\\.)*'$/.test(trimmed) || /^`(?:[^`\\]|\\.)*`$/.test(trimmed);
}
/**
 * Starting right after the `{{ __html: ` marker (two braces already
 * open), scans forward until both are closed, skipping over quoted /
 * templated content so a `}` inside a string is never mistaken for the
 * end of the expression. Returns the raw expression text (trailing
 * closing braces stripped) and whether a `${` interpolation was seen.
 */
function extractExpression(content, startIndex) {
    let depth = 2; // the two `{` already consumed by MARKER_RE
    let i = startIndex;
    let inString = null;
    let sawInterpolation = false;
    while (i < content.length && depth > 0) {
        const ch = content[i];
        if (inString) {
            if (ch === "\\") {
                i += 2;
                continue;
            }
            if (ch === inString) {
                inString = null;
            }
            else if (inString === "`" && ch === "$" && content[i + 1] === "{") {
                sawInterpolation = true;
            }
        }
        else if (ch === '"' || ch === "'" || ch === "`") {
            inString = ch;
        }
        else if (ch === "{") {
            depth++;
        }
        else if (ch === "}") {
            depth--;
        }
        i++;
    }
    const raw = content
        .slice(startIndex, i)
        .replace(/\}\s*\}\s*$/, "")
        .trim();
    return { raw, nextIndex: i, sawInterpolation };
}
function scanFile(file) {
    const violations = [];
    const content = file.content;
    MARKER_RE.lastIndex = 0;
    while (MARKER_RE.exec(content) !== null) {
        const { raw, nextIndex, sawInterpolation } = extractExpression(content, MARKER_RE.lastIndex);
        const isStatic = !sawInterpolation && isStaticStringLiteral(raw);
        if (!isStatic) {
            violations.push({
                category: "XSS_DANGEROUS_HTML",
                severity: "CRITICAL",
                detail: `dangerouslySetInnerHTML receives a dynamic expression ("${raw}") instead of a static string — potential XSS if it carries unsanitized content.`,
                location: file.path,
                // Cannot be auto-repaired: removing the prop would break the
                // component's rendering. Requires a sanitizer (e.g. DOMPurify)
                // to be added deliberately.
                cleanable: false,
            });
        }
        MARKER_RE.lastIndex = nextIndex;
    }
    MARKER_RE.lastIndex = 0;
    return violations;
}
class XSSScanner {
    scan(project) {
        const violations = [];
        for (const file of project.files) {
            violations.push(...scanFile(file));
        }
        // Non-cleanable by design — output is never mutated by this scanner.
        return { violations, project };
    }
}
exports.XSSScanner = XSSScanner;
