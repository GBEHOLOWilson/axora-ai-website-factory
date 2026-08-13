"use strict";
/**
 * DependencyGuard.ts
 *
 * Protects against dependency hallucination ("slopsquatting"): an LLM
 * can suggest a plausible-looking npm package name that does not exist
 * yet. If nothing ever checks that, an attacker can register that exact
 * name after the fact with malicious code inside — and it will be
 * installed by anyone who trusted the model's suggestion.
 *
 * This guard never silently approves an unknown package. It checks
 * against a maintained allowlist (offline-safe, no network dependency in
 * this sandbox) and flags anything else as UNVERIFIED. The
 * `PackageExistenceChecker` seam lets a real registry lookup (e.g.
 * `npm view <pkg>`) be plugged in later without touching this file or
 * any calling code — see index.ts for how it is wired.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DependencyGuard = void 0;
exports.createAllowlistChecker = createAllowlistChecker;
/** Default checker: allowlist-only, works with zero network access. */
function createAllowlistChecker(allowlist) {
    const set = new Set(allowlist.map((p) => p.toLowerCase()));
    return (packageName) => set.has(packageName.toLowerCase());
}
class DependencyGuard {
    packageExists;
    constructor(policy, packageExists = createAllowlistChecker(policy.dependencyAllowlist)) {
        this.packageExists = packageExists;
    }
    async check(output) {
        const violations = [];
        for (const dependency of output.dependencies) {
            const trusted = await this.packageExists(dependency);
            if (!trusted) {
                violations.push({
                    category: "HALLUCINATED_DEPENDENCY",
                    severity: "MEDIUM",
                    detail: `Dependency "${dependency}" is not on the trusted allowlist and could not be verified — flagged as UNVERIFIED rather than silently approved.`,
                    location: "dependencies",
                    // Not auto-cleanable: silently deleting a declared dependency
                    // could break the generated project's build. A human/CI step
                    // must confirm it (or a real registry lookup can be plugged in).
                    cleanable: false,
                });
            }
        }
        // DependencyGuard never mutates the output — it only annotates risk.
        return { violations, output };
    }
}
exports.DependencyGuard = DependencyGuard;
