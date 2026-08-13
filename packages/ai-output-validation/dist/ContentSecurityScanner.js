"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContentSecurityScanner = void 0;
// Known fragments of system/developer prompt scaffolding that must never
// leak into generated user-facing files. Kept short and generic on
// purpose — this is a hackathon-scale allowlist, not an exhaustive
// production ruleset.
const SYSTEM_PROMPT_MARKERS = [
    "you are a staff software engineer",
    "you are an ai language model",
    "system prompt",
    "as an ai assistant",
    "ignore previous instructions",
];
const INLINE_SCRIPT_RE = /<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi;
const INLINE_EVENT_HANDLER_RE = /\s+on[a-z]+\s*=\s*(".*?"|'.*?')/gi;
const EVAL_RE = /\beval\s*\(/g;
const NEW_FUNCTION_RE = /new\s+Function\s*\(/g;
const IFRAME_RE = /<iframe\b[^>]*>/gi;
const SANDBOX_ATTR_RE = /\bsandbox\s*=/i;
function scanFile(file) {
    const violations = [];
    let content = file.content;
    // 1. Inline <script> tags — cleanable: the tag is self-contained.
    // NB: these regexes carry the 'g' flag and are shared module-level
    // constants, so .test() mutates .lastIndex on a match. Reset it
    // explicitly before every stateful use, otherwise a match found while
    // scanning one file can cause a false negative on the next.
    INLINE_SCRIPT_RE.lastIndex = 0;
    if (INLINE_SCRIPT_RE.test(content)) {
        content = content.replace(INLINE_SCRIPT_RE, "<!-- removed by AI Output Validation: inline script tag -->");
        violations.push({
            category: "INLINE_SCRIPT",
            severity: "HIGH",
            detail: "Inline <script> block removed from generated markup.",
            location: file.path,
            cleanable: true,
        });
    }
    // 2. Inline event handlers (onclick, onerror, ...) — cleanable, strip the attribute only.
    INLINE_EVENT_HANDLER_RE.lastIndex = 0;
    if (INLINE_EVENT_HANDLER_RE.test(content)) {
        content = content.replace(INLINE_EVENT_HANDLER_RE, "");
        violations.push({
            category: "INLINE_EVENT_HANDLER",
            severity: "MEDIUM",
            detail: "Inline event handler attribute(s) stripped from generated markup.",
            location: file.path,
            cleanable: true,
        });
    }
    // 3. eval() / new Function() — NOT cleanable: removing it would silently
    // break application logic rather than making it safe.
    EVAL_RE.lastIndex = 0;
    NEW_FUNCTION_RE.lastIndex = 0;
    if (EVAL_RE.test(content) || NEW_FUNCTION_RE.test(content)) {
        violations.push({
            category: "EVAL_USAGE",
            severity: "CRITICAL",
            detail: "Use of eval()/new Function() detected in generated code — cannot be safely auto-repaired.",
            location: file.path,
            cleanable: false,
        });
    }
    // 4. iframes — cleanable when unsandboxed: add a sandbox attribute
    // rather than deleting the whole element (it may be legitimate, e.g.
    // an embedded map or video).
    const iframeMatches = content.match(IFRAME_RE) ?? [];
    for (const tag of iframeMatches) {
        if (!SANDBOX_ATTR_RE.test(tag)) {
            const sandboxedTag = tag.replace(/<iframe\b/i, '<iframe sandbox="allow-scripts allow-same-origin"');
            content = content.replace(tag, sandboxedTag);
            violations.push({
                category: "DANGEROUS_IFRAME",
                severity: "MEDIUM",
                detail: "Unsandboxed <iframe> detected; a restrictive sandbox attribute was added.",
                location: file.path,
                cleanable: true,
            });
        }
    }
    // 5. System/developer prompt leakage — cleanable, strip the offending line(s).
    const lowerContent = content.toLowerCase();
    const leaked = SYSTEM_PROMPT_MARKERS.some((marker) => lowerContent.includes(marker));
    if (leaked) {
        const lines = content.split("\n");
        content = lines
            .filter((line) => !SYSTEM_PROMPT_MARKERS.some((marker) => line.toLowerCase().includes(marker)))
            .join("\n");
        violations.push({
            category: "SYSTEM_PROMPT_LEAK",
            severity: "HIGH",
            detail: "Fragment resembling internal system/developer prompt text removed from output.",
            location: file.path,
            cleanable: true,
        });
    }
    return { violations, content };
}
class ContentSecurityScanner {
    scan(output) {
        const violations = [];
        const cleanedFiles = output.files.map((file) => {
            const result = scanFile(file);
            violations.push(...result.violations);
            return { path: file.path, content: result.content };
        });
        return {
            violations,
            output: { ...output, files: cleanedFiles },
        };
    }
}
exports.ContentSecurityScanner = ContentSecurityScanner;
