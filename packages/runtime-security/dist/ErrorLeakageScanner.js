"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorLeakageScanner = void 0;
/**
 * ErrorLeakageScanner.ts
 *
 * Looks for error handlers that forward implementation details (stack
 * traces, raw Error objects, internal messages) straight to the HTTP
 * client. This is a runtime concern, not a source-review concern:
 * Code Security (Layer 3) audits code shape (dangerouslySetInnerHTML,
 * injection patterns); this scanner specifically audits the boundary
 * between "what the server knows" and "what a random visitor is
 * allowed to see" once an error actually occurs in production.
 *
 * Every match here is auto-fixable: replacing an internals-leaking
 * response with a generic message is always safe from a functional
 * standpoint (the endpoint still returns an error), and the original
 * detail is expected to already be captured by server-side logging,
 * not lost.
 */
class ErrorLeakageScanner {
    name = "ErrorLeakageScanner";
    static RULES = [
        {
            pattern: /reply\.send\(\s*(\w+)\.stack\s*\)/g,
            detail: "Sends the raw stack trace of a caught error directly in the HTTP response.",
            severity: "HIGH",
            replacement: 'reply.send({ error: "Internal Server Error" })',
        },
        {
            pattern: /reply\.send\(\s*(?:err|error|e)\s*\)/g,
            detail: "Sends the raw caught error object directly in the HTTP response, which may serialize its message and stack.",
            severity: "HIGH",
            replacement: 'reply.send({ error: "Internal Server Error" })',
        },
        {
            pattern: /\.json\(\s*\{\s*[^}]*stack\s*:\s*(?:err|error|e)\.stack[^}]*\}\s*\)/gi,
            detail: "Includes the error stack trace as a field in a JSON error response.",
            severity: "HIGH",
            replacement: '.json({ error: "Internal Server Error" })',
        },
    ];
    scan(context) {
        const violations = [];
        for (const file of context.files) {
            for (const rule of ErrorLeakageScanner.RULES) {
                const pattern = new RegExp(rule.pattern.source, rule.pattern.flags);
                const matches = file.content.match(pattern);
                if (!matches) {
                    continue;
                }
                for (const match of matches) {
                    violations.push({
                        category: "ERROR_DETAIL_LEAKAGE",
                        severity: rule.severity,
                        detail: `${rule.detail} ("${match.trim()}")`,
                        location: file.path,
                        autoFixed: true,
                    });
                }
            }
        }
        return violations;
    }
    clean(files) {
        return files.map((file) => {
            let content = file.content;
            for (const rule of ErrorLeakageScanner.RULES) {
                const pattern = new RegExp(rule.pattern.source, rule.pattern.flags);
                content = content.replace(pattern, rule.replacement);
            }
            return { path: file.path, content };
        });
    }
}
exports.ErrorLeakageScanner = ErrorLeakageScanner;
