/**
 * Shared types for the Build Security layer (Layer 4 of the TECH ONE Security Engine).
 *
 * Contract note: unlike Layer 1 (Prompt Security), there is no LLM to loop back to at this
 * stage, so RETRY does not exist here. Only PASS / CLEANED / BLOCKED are valid outcomes,
 * consistent with Layer 3 (Code Security).
 */
export interface FileEntry {
    path: string;
    content: string;
}
export type SecuritySeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type SecurityStatus = 'PASS' | 'CLEANED' | 'BLOCKED';
/** Adapts how strict the aggregator is when deciding BLOCKED vs CLEANED vs PASS. */
export type SecurityPolicyLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type ScannerId = 'DEPENDENCY_VULNERABILITY' | 'SUPPLY_CHAIN_SCRIPT' | 'CLIENT_SECRET_EXPOSURE' | 'BUILD_SCRIPT' | 'LOCKFILE_INTEGRITY';
export interface Violation {
    id: string;
    scanner: ScannerId;
    severity: SecuritySeverity;
    message: string;
    filePath?: string;
    evidence?: string;
    recommendation: string;
    autoFixable: boolean;
    autoFixed: boolean;
}
export interface ProjectContext {
    projectId: string;
    userId: string;
    projectType: string;
}
export type LockfileName = 'package-lock.json' | 'yarn.lock' | 'pnpm-lock.yaml';
export interface LockfileEntry {
    name: LockfileName;
    content: string;
}
export interface BuildSecurityInput {
    /** Every file of the assembled project that Build Security needs to look at
     *  (at minimum package.json; .env* files and source files if available). */
    files: FileEntry[];
    lockfiles: LockfileEntry[];
    projectContext: ProjectContext;
    securityPolicy: SecurityPolicyLevel;
}
export interface ScannerResult {
    violations: Violation[];
    /** Present only when a scanner produced an auto-fixed replacement for package.json. */
    sanitizedPackageJson?: string;
}
export interface BuildSecurityOutput {
    status: SecurityStatus;
    riskScore: number;
    violations: Violation[];
    sanitizedOutput?: FileEntry[];
    recommendations: string[];
    executionTime: number;
    securityReport: string;
}
/** Minimal parsed shape of package.json this layer cares about. */
export interface ParsedPackageJson {
    name?: string;
    version?: string;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    scripts?: Record<string, string>;
}
export interface ResolvedDependency {
    name: string;
    /** Declared range from package.json, e.g. "^4.17.15". */
    declaredRange?: string;
    /** Resolved exact version from a lockfile, when available. */
    resolvedVersion?: string;
}
export interface KnownVulnerability {
    packageName: string;
    /** Inclusive upper bound: any resolved/declared version strictly below this is affected. */
    fixedInVersion: string;
    severity: SecuritySeverity;
    advisory: string;
    cve: string;
}
