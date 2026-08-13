"use strict";
/**
 * EnvironmentVariableScanner.ts
 *
 * Collects every `process.env.X` read across the project, then checks
 * each name against what's actually declared — in a `.env*` file, or in
 * a docker-compose `environment:` block. A variable read but never
 * declared anywhere will be `undefined` at runtime, which is exactly the
 * kind of failure that only shows up after deployment, not during local
 * development where a developer's own shell often has it set.
 *
 * Fixable: a missing variable gets a placeholder appended to a `.env`
 * file in the sanitized project, flagged for the user to fill in — this
 * unblocks the build without inventing a real secret value.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnvironmentVariableScanner = void 0;
const ENV_USAGE_RE = /process\.env\.([A-Z][A-Z0-9_]*)/g;
const ENV_FILE_PATH_RE = /(^|\/)\.env(\..+)?$/;
const ENV_FILE_DECLARATION_RE = /^\s*([A-Z][A-Z0-9_]*)\s*=/gm;
const DOCKER_COMPOSE_PATH_RE = /docker-compose.*\.ya?ml$/i;
const COMPOSE_DECLARATION_RE = /^\s*-?\s*([A-Z][A-Z0-9_]*)\s*[:=]/gm;
function collectUsedVars(files) {
    const used = new Set();
    for (const file of files) {
        ENV_USAGE_RE.lastIndex = 0;
        let match;
        while ((match = ENV_USAGE_RE.exec(file.content)) !== null) {
            if (match[1])
                used.add(match[1]);
        }
    }
    ENV_USAGE_RE.lastIndex = 0;
    return used;
}
function collectDeclaredVars(files) {
    const declared = new Set();
    for (const file of files) {
        if (ENV_FILE_PATH_RE.test(file.path)) {
            ENV_FILE_DECLARATION_RE.lastIndex = 0;
            let match;
            while ((match = ENV_FILE_DECLARATION_RE.exec(file.content)) !== null) {
                if (match[1])
                    declared.add(match[1]);
            }
            ENV_FILE_DECLARATION_RE.lastIndex = 0;
        }
        else if (DOCKER_COMPOSE_PATH_RE.test(file.path)) {
            COMPOSE_DECLARATION_RE.lastIndex = 0;
            let match;
            while ((match = COMPOSE_DECLARATION_RE.exec(file.content)) !== null) {
                if (match[1])
                    declared.add(match[1]);
            }
            COMPOSE_DECLARATION_RE.lastIndex = 0;
        }
    }
    return declared;
}
class EnvironmentVariableScanner {
    scan(project) {
        const used = collectUsedVars(project.files);
        const declared = collectDeclaredVars(project.files);
        const missing = [...used].filter((name) => !declared.has(name)).sort();
        if (missing.length === 0) {
            return { violations: [], project };
        }
        const violations = missing.map((name) => ({
            category: "MISSING_ENV_VAR",
            severity: "MEDIUM",
            detail: `"${name}" is read via process.env but never declared in a .env file or docker-compose config.`,
            location: name,
            fixable: true,
        }));
        const existingEnvFile = project.files.find((f) => f.path === ".env");
        const placeholderLines = missing.map((name) => `${name}=CHANGE_ME`).join("\n");
        let updatedFiles;
        if (existingEnvFile) {
            updatedFiles = project.files.map((f) => f.path === ".env" ? { path: f.path, content: `${f.content.trimEnd()}\n${placeholderLines}\n` } : f);
        }
        else {
            updatedFiles = [...project.files, { path: ".env", content: `${placeholderLines}\n` }];
        }
        return {
            violations,
            project: { ...project, files: updatedFiles },
        };
    }
}
exports.EnvironmentVariableScanner = EnvironmentVariableScanner;
