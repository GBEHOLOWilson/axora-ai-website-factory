"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nextViolationId = nextViolationId;
exports.makeViolation = makeViolation;
exports.findFile = findFile;
exports.findFiles = findFiles;
exports.tryParsePackageJson = tryParsePackageJson;
exports.computeRiskScore = computeRiskScore;
exports.parseVersion = parseVersion;
exports.isVersionBelow = isVersionBelow;
exports.resolveVersionFromLockfile = resolveVersionFromLockfile;
let violationCounter = 0;
/** Deterministic, collision-resistant enough id for a single analysis run. */
function nextViolationId(scanner) {
    violationCounter += 1;
    return `${scanner}-${Date.now().toString(36)}-${violationCounter}`;
}
function makeViolation(scanner, severity, message, recommendation, options = {}) {
    return {
        id: nextViolationId(scanner),
        scanner,
        severity,
        message,
        recommendation,
        filePath: options.filePath,
        evidence: options.evidence,
        autoFixable: options.autoFixable ?? false,
        autoFixed: options.autoFixed ?? false,
    };
}
function findFile(files, predicate) {
    return files.find((f) => predicate(f.path.toLowerCase()));
}
function findFiles(files, predicate) {
    return files.filter((f) => predicate(f.path.toLowerCase()));
}
/**
 * Parses package.json defensively. A malformed or unparsable package.json is a build-security
 * concern in itself (it will fail the real build), so callers surface that as a violation
 * rather than throwing.
 */
function tryParsePackageJson(raw) {
    if (!raw)
        return null;
    try {
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null)
            return null;
        return parsed;
    }
    catch {
        return null;
    }
}
const SEVERITY_WEIGHT = {
    LOW: 5,
    MEDIUM: 12,
    HIGH: 25,
    CRITICAL: 40,
};
/**
 * Aggregates violation severities into a single 0-100 risk score.
 * Diminishing returns are applied beyond the first few violations so that a long tail of LOW
 * findings cannot mathematically outweigh a single CRITICAL one.
 */
function computeRiskScore(violations) {
    if (violations.length === 0)
        return 0;
    const sorted = [...violations].sort((a, b) => SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity]);
    let score = 0;
    sorted.forEach((violation, index) => {
        const decay = 1 / (1 + index * 0.35);
        score += SEVERITY_WEIGHT[violation.severity] * decay;
    });
    return Math.max(0, Math.min(100, Math.round(score)));
}
/** Parses a simplified semver-like "major.minor.patch" version, ignoring pre-release tags. */
function parseVersion(version) {
    const cleaned = version.trim().replace(/^[\^~>=<]+/, '');
    const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)/);
    if (!match)
        return null;
    return [Number(match[1]), Number(match[2]), Number(match[3])];
}
/** Returns true when `version` is strictly lower than `bound` (major.minor.patch comparison). */
function isVersionBelow(version, bound) {
    const v = parseVersion(version);
    const b = parseVersion(bound);
    if (!v || !b)
        return false;
    for (let i = 0; i < 3; i += 1) {
        if (v[i] !== b[i])
            return v[i] < b[i];
    }
    return false;
}
/**
 * Looks up the exact version a package manager actually resolved for `dependencyName`, using
 * whichever lockfile was assembled with the project.
 *
 * Why this matters: a declared range like "^4.17.15" is satisfied by npm installing 4.17.21
 * (the current, patched release) by default — the lower bound of a caret/tilde range is not
 * what actually gets installed. Checking only the declared range's lower bound (as if it were
 * the resolved version) produces false positives on the overwhelming majority of real-world
 * caret/tilde declarations. The lockfile records what was *actually* resolved, so it must be
 * consulted first; the declared range is only a fallback when no lockfile entry can be found
 * (e.g. no lockfile was supplied at all).
 */
function resolveVersionFromLockfile(lockfiles, dependencyName) {
    const escaped = dependencyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const lockfile of lockfiles) {
        if (lockfile.name === 'package-lock.json') {
            try {
                const parsed = JSON.parse(lockfile.content);
                // npm v2/v3 shape: "node_modules/<name>": { "version": "..." }
                const fromPackages = parsed.packages?.[`node_modules/${dependencyName}`]?.version;
                if (fromPackages)
                    return fromPackages;
                // npm v1 shape: "dependencies": { "<name>": { "version": "..." } }
                const fromDependencies = parsed.dependencies?.[dependencyName]?.version;
                if (fromDependencies)
                    return fromDependencies;
            }
            catch {
                // Malformed package-lock.json — fall through to other lockfiles / the declared range.
            }
        }
        else if (lockfile.name === 'yarn.lock') {
            // Entry header, e.g. `lodash@^4.17.15:` or `"lodash@^4.17.15", "lodash@^4.17.20":`,
            // followed a couple of lines later by `  version "4.17.21"`.
            const headerRe = new RegExp(`(^|\\n)"?${escaped}@[^\\n]*:\\n(?:[^\\n]*\\n){0,4}?\\s*version\\s+"([^"]+)"`, 'm');
            const match = headerRe.exec(lockfile.content);
            if (match?.[2])
                return match[2];
        }
        // pnpm-lock.yaml: intentionally not parsed here (YAML structure differs enough that a
        // regex heuristic would be unreliable) — falls back to the declared-range check below.
    }
    return null;
}
