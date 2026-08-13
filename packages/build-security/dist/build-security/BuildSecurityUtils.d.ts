import { FileEntry, LockfileEntry, ParsedPackageJson, ScannerId, SecuritySeverity, Violation } from './types';
/** Deterministic, collision-resistant enough id for a single analysis run. */
export declare function nextViolationId(scanner: ScannerId): string;
export declare function makeViolation(scanner: ScannerId, severity: SecuritySeverity, message: string, recommendation: string, options?: {
    filePath?: string;
    evidence?: string;
    autoFixable?: boolean;
    autoFixed?: boolean;
}): Violation;
export declare function findFile(files: FileEntry[], predicate: (path: string) => boolean): FileEntry | undefined;
export declare function findFiles(files: FileEntry[], predicate: (path: string) => boolean): FileEntry[];
/**
 * Parses package.json defensively. A malformed or unparsable package.json is a build-security
 * concern in itself (it will fail the real build), so callers surface that as a violation
 * rather than throwing.
 */
export declare function tryParsePackageJson(raw: string | undefined): ParsedPackageJson | null;
/**
 * Aggregates violation severities into a single 0-100 risk score.
 * Diminishing returns are applied beyond the first few violations so that a long tail of LOW
 * findings cannot mathematically outweigh a single CRITICAL one.
 */
export declare function computeRiskScore(violations: Violation[]): number;
/** Parses a simplified semver-like "major.minor.patch" version, ignoring pre-release tags. */
export declare function parseVersion(version: string): [number, number, number] | null;
/** Returns true when `version` is strictly lower than `bound` (major.minor.patch comparison). */
export declare function isVersionBelow(version: string, bound: string): boolean;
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
export declare function resolveVersionFromLockfile(lockfiles: LockfileEntry[], dependencyName: string): string | null;
