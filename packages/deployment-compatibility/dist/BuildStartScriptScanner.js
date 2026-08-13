"use strict";
/**
 * BuildStartScriptScanner.ts
 *
 * Wayhost's deployment pipeline runs `npm run build` then `npm run
 * start` (or the container equivalent) — if either script is missing or
 * empty, deployment fails immediately with no useful error until it
 * does. Not auto-fixable: inventing a plausible-looking build/start
 * command risks masking a real project misconfiguration rather than
 * fixing it.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildStartScriptScanner = void 0;
function isMissingOrEmpty(script) {
    return script === undefined || script.trim().length === 0;
}
class BuildStartScriptScanner {
    scan(project) {
        const violations = [];
        const scripts = project.packageJson.scripts ?? {};
        if (isMissingOrEmpty(scripts["build"])) {
            violations.push({
                category: "MISSING_BUILD_SCRIPT",
                severity: "HIGH",
                detail: 'package.json#scripts.build is missing or empty — Wayhost cannot build the project.',
                location: "package.json#scripts.build",
                fixable: false,
            });
        }
        if (isMissingOrEmpty(scripts["start"])) {
            violations.push({
                category: "MISSING_START_SCRIPT",
                severity: "HIGH",
                detail: 'package.json#scripts.start is missing or empty — Wayhost cannot start the built project.',
                location: "package.json#scripts.start",
                fixable: false,
            });
        }
        return { violations, project };
    }
}
exports.BuildStartScriptScanner = BuildStartScriptScanner;
