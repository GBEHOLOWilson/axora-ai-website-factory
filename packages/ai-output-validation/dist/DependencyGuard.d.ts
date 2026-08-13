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
import type { IDependencyGuard, PackageExistenceChecker } from "./interfaces";
import type { GeneratedProjectOutput, PolicyConfig, StepResult } from "./types";
/** Default checker: allowlist-only, works with zero network access. */
export declare function createAllowlistChecker(allowlist: readonly string[]): PackageExistenceChecker;
export declare class DependencyGuard implements IDependencyGuard {
    private readonly packageExists;
    constructor(policy: PolicyConfig, packageExists?: PackageExistenceChecker);
    check(output: GeneratedProjectOutput): Promise<StepResult>;
}
