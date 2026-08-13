"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.InjectionScanner = void 0;
const SQL_KEYWORDS = "(SELECT|INSERT|UPDATE|DELETE|DROP)";
// Template literal containing a SQL keyword AND an interpolation.
const SQL_TEMPLATE_RE = new RegExp("`[^`]*\\b" + SQL_KEYWORDS + "\\b[^`]*\\$\\{[^}]+\\}[^`]*`", "gi");
// Quoted SQL string immediately followed by string concatenation.
const SQL_CONCAT_RE = new RegExp('(["\'])(?:(?!\\1).)*\\b' + SQL_KEYWORDS + '\\b(?:(?!\\1).)*\\1\\s*\\+', "gi");
const COMMAND_EXEC_RE = /\b(exec|execSync|spawn)\s*\(\s*(`[^`]*\$\{[^}]+\}[^`]*`|[^,)]*\+[^,)]*)/g;
const FS_READ_WRITE_RE = /\b(readFile(?:Sync)?|writeFile(?:Sync)?|createReadStream)\s*\(\s*([^,)]+)/g;
const UNTRUSTED_SOURCE_RE = /\breq\.(query|params|body)\b/;
function resetAll(...regexes) {
    for (const r of regexes)
        r.lastIndex = 0;
}
function scanFile(file) {
    const violations = [];
    const content = file.content;
    resetAll(SQL_TEMPLATE_RE, SQL_CONCAT_RE, COMMAND_EXEC_RE, FS_READ_WRITE_RE);
    if (SQL_TEMPLATE_RE.test(content) || SQL_CONCAT_RE.test(content)) {
        violations.push({
            category: "SQL_INJECTION",
            severity: "CRITICAL",
            detail: "SQL statement appears to be built via string interpolation/concatenation instead of parameterized queries.",
            location: file.path,
            cleanable: false,
        });
    }
    resetAll(SQL_TEMPLATE_RE, SQL_CONCAT_RE);
    let cmdMatch;
    while ((cmdMatch = COMMAND_EXEC_RE.exec(content)) !== null) {
        violations.push({
            category: "COMMAND_INJECTION",
            severity: "CRITICAL",
            detail: `"${cmdMatch[1]}()" is called with a dynamically built argument — potential OS command injection.`,
            location: file.path,
            cleanable: false,
        });
    }
    COMMAND_EXEC_RE.lastIndex = 0;
    let fsMatch;
    while ((fsMatch = FS_READ_WRITE_RE.exec(content)) !== null) {
        const arg = fsMatch[2] ?? "";
        if (UNTRUSTED_SOURCE_RE.test(arg)) {
            violations.push({
                category: "PATH_TRAVERSAL",
                severity: "HIGH",
                detail: `"${fsMatch[1]}()" receives a path derived directly from request input without visible normalization/whitelisting.`,
                location: file.path,
                cleanable: false,
            });
        }
    }
    FS_READ_WRITE_RE.lastIndex = 0;
    return violations;
}
class InjectionScanner {
    scan(project) {
        const violations = [];
        for (const file of project.files) {
            violations.push(...scanFile(file));
        }
        return { violations, project };
    }
}
exports.InjectionScanner = InjectionScanner;
