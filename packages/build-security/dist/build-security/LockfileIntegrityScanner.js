"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LockfileIntegrityScanner = void 0;
const BuildSecurityUtils_1 = require("./BuildSecurityUtils");
/**
 * Without a trustworthy, single lockfile, `npm install` can resolve different transitive
 * versions on two different runs — the build that was tested (and scanned by the other four
 * scanners in this layer) is not guaranteed to be the build that gets deployed. This scanner
 * does not touch package-manager registries; it only reasons about what was assembled.
 */
class LockfileIntegrityScanner {
    constructor() {
        this.name = 'LockfileIntegrityScanner';
    }
    scan(files, _context, lockfiles = []) {
        const packageJsonFile = files.find((f) => f.path.toLowerCase().endsWith('package.json'));
        const pkg = (0, BuildSecurityUtils_1.tryParsePackageJson)(packageJsonFile?.content);
        if (!pkg) {
            return { violations: [] };
        }
        const violations = [];
        if (lockfiles.length === 0) {
            violations.push((0, BuildSecurityUtils_1.makeViolation)('LOCKFILE_INTEGRITY', 'HIGH', 'No lockfile (package-lock.json / yarn.lock / pnpm-lock.yaml) was found alongside package.json.', 'Commit a lockfile so dependency resolution is reproducible between the build that was scanned and the build that gets deployed.', { filePath: packageJsonFile?.path, autoFixable: false }));
        }
        else if (lockfiles.length > 1) {
            violations.push((0, BuildSecurityUtils_1.makeViolation)('LOCKFILE_INTEGRITY', 'MEDIUM', `Multiple lockfiles were found (${lockfiles.map((l) => l.name).join(', ')}), which can make different package managers resolve conflicting dependency trees.`, 'Keep a single package manager and a single lockfile for this project; delete the others.', { filePath: packageJsonFile?.path, autoFixable: false }));
        }
        else {
            const lockfile = lockfiles[0];
            const allDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
            const missingFromLockfile = Object.keys(allDeps).filter((dep) => !this.isDependencyPresent(lockfile.content, dep));
            if (missingFromLockfile.length > 0) {
                violations.push((0, BuildSecurityUtils_1.makeViolation)('LOCKFILE_INTEGRITY', 'HIGH', `${lockfile.name} appears out of sync with package.json — missing an entry for: ${missingFromLockfile.join(', ')}.`, `Regenerate ${lockfile.name} (e.g. run the install command locally) and commit the result so it matches package.json exactly.`, { filePath: lockfile.name, autoFixable: false }));
            }
        }
        return { violations };
    }
    /**
     * A dependency can appear in a lockfile in several shapes depending on the package manager
     * and lockfile version: npm v1 ("dependencies": {"react": ...}), npm v2/v3
     * ("node_modules/react": ...), or yarn.lock ("react@^18.0.0:" / react@^18.0.0:). We only need
     * to know it is *present somewhere*, not parse the exact resolved version.
     */
    isDependencyPresent(lockfileContent, dependencyName) {
        const escaped = dependencyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const patterns = [
            new RegExp(`"${escaped}"\\s*:`), // npm v1: "react": { ... }
            new RegExp(`node_modules/${escaped}"`), // npm v2/v3: "node_modules/react": { ... }
            new RegExp(`(^|\\s|")${escaped}@`, 'm'), // yarn.lock: react@^18.0.0: or "react@^18.0.0":
        ];
        return patterns.some((p) => p.test(lockfileContent));
    }
}
exports.LockfileIntegrityScanner = LockfileIntegrityScanner;
