"use strict";
/**
 * ConfigSecurityScanner.ts
 *
 * Two configuration-level checks that live in server code rather than
 * markup, so they belong here rather than in ContentSecurityScanner
 * (Layer 2), which only ever sees fragments, not a full server file:
 *
 *  - CORS wildcard (`Access-Control-Allow-Origin: *` / `cors({ origin: '*' })`)
 *  - Cookies missing `HttpOnly` / `Secure` / `SameSite`
 *
 * Both are auto-cleanable with a safe, conservative default — unlike
 * XSS/injection findings, fixing these does not change application
 * logic, only tightens a configuration value.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigSecurityScanner = void 0;
const CORS_HEADER_WILDCARD_RE = /(Access-Control-Allow-Origin['"]?\s*[,:]\s*)['"]\*['"]/g;
const CORS_OPTION_WILDCARD_RE = /(origin\s*:\s*)['"]\*['"]/g;
const COOKIE_CALL_RE = /res\.cookie\(\s*([^,]+?),\s*([^,]+?)(?:,\s*\{([^}]*)\})?\s*\)/g;
function hasFlag(options, flag) {
    return new RegExp(`\\b${flag}\\b\\s*:`, "i").test(options);
}
function scanFile(file, policy) {
    const violations = [];
    let content = file.content;
    // --- CORS wildcard --------------------------------------------------
    for (const re of [CORS_HEADER_WILDCARD_RE, CORS_OPTION_WILDCARD_RE]) {
        re.lastIndex = 0;
        if (re.test(content)) {
            re.lastIndex = 0;
            content = content.replace(re, `$1"${policy.trustedCorsOrigin}"`);
            violations.push({
                category: "CORS_WILDCARD",
                severity: "MEDIUM",
                detail: `Wildcard CORS origin replaced with the policy's trusted origin placeholder ("${policy.trustedCorsOrigin}") — update it to your real deployed origin.`,
                location: file.path,
                cleanable: true,
            });
        }
        re.lastIndex = 0;
    }
    // --- Insecure cookies -------------------------------------------------
    COOKIE_CALL_RE.lastIndex = 0;
    content = content.replace(COOKIE_CALL_RE, (full, name, value, options) => {
        const currentOptions = options ?? "";
        const missing = [];
        if (!hasFlag(currentOptions, "httpOnly"))
            missing.push("httpOnly: true");
        if (!hasFlag(currentOptions, "secure"))
            missing.push("secure: true");
        if (!hasFlag(currentOptions, "sameSite"))
            missing.push('sameSite: "strict"');
        if (missing.length === 0)
            return full;
        violations.push({
            category: "INSECURE_COOKIE",
            severity: "MEDIUM",
            detail: `res.cookie() call missing [${missing.join(", ")}] — flags added automatically.`,
            location: file.path,
            cleanable: true,
        });
        const mergedOptions = [currentOptions.trim().replace(/,$/, ""), missing.join(", ")]
            .filter((part) => part.length > 0)
            .join(", ");
        return `res.cookie(${name}, ${value}, { ${mergedOptions} })`;
    });
    COOKIE_CALL_RE.lastIndex = 0;
    return { violations, content };
}
class ConfigSecurityScanner {
    policy;
    constructor(policy) {
        this.policy = policy;
    }
    scan(project) {
        const violations = [];
        const cleanedFiles = project.files.map((file) => {
            const result = scanFile(file, this.policy);
            violations.push(...result.violations);
            return { path: file.path, content: result.content };
        });
        return { violations, project: { files: cleanedFiles } };
    }
}
exports.ConfigSecurityScanner = ConfigSecurityScanner;
