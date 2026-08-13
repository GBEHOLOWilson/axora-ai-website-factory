/**
 * types/index.ts
 *
 * Shared types for the Code Security module (Security Engine — Layer 3).
 * Same Common Security Contract shape as Layers 1 and 2, so all three
 * remain interchangeable inside the Security Engine orchestrator.
 */
/** This layer never round-trips to the LLM — no RETRY, only 3 outcomes. */
export type CodeStatus = "PASS" | "CLEANED" | "BLOCKED";
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type SecurityPolicyLevel = "LOW" | "MEDIUM" | "HIGH";
export type CodeViolationCategory = "XSS_DANGEROUS_HTML" | "SQL_INJECTION" | "COMMAND_INJECTION" | "PATH_TRAVERSAL" | "WEAK_RANDOM" | "WEAK_HASH" | "HARDCODED_SECRET" | "CORS_WILDCARD" | "INSECURE_COOKIE" | "PROTOTYPE_POLLUTION";
export interface CodeViolation {
    category: CodeViolationCategory;
    severity: Severity;
    detail: string;
    location: string;
    cleanable: boolean;
}
export interface GeneratedFile {
    path: string;
    content: string;
}
export interface GeneratedProject {
    files: GeneratedFile[];
}
export interface ProjectContext {
    projectId: string;
    projectType: string;
    sector?: string;
    securityPolicyLevel: SecurityPolicyLevel;
}
export interface CodeSecurityInput {
    project: GeneratedProject;
    projectContext: ProjectContext;
}
export interface SecurityReport {
    title: string;
    generatedAt: string;
    decision: CodeStatus;
    riskScore: number;
    violations: CodeViolation[];
    recommendations: string[];
}
export interface CodeSecurityResult {
    status: CodeStatus;
    riskScore: number;
    sanitizedProject: GeneratedProject | null;
    violations: CodeViolation[];
    recommendations: string[];
    executionTime: string;
    securityReport: SecurityReport;
}
export interface CodePolicyConfig {
    level: SecurityPolicyLevel;
    /** riskScore at or above this value forces BLOCKED. */
    blockThreshold: number;
    /** Origin used to replace a CORS wildcard when auto-cleaning. */
    trustedCorsOrigin: string;
}
export interface StepResult {
    violations: CodeViolation[];
    project: GeneratedProject;
}
export interface CodeSecurityLogEntry {
    timestamp: string;
    projectId: string;
    riskScore: number;
    violationCount: number;
    decision: CodeStatus;
    executionTime: string;
}
