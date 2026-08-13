/**
 * types/index.ts
 *
 * Shared type definitions for the Runtime Security module (Layer 7).
 *
 * This layer sits after Deployment Compatibility Engine (Layer 6) and
 * before the final Security Assessment Report (Layer 8). It stays on
 * static analysis of the generated Fastify server code — there is no
 * live process to probe in this sandbox — but the *category* of what
 * it looks for is runtime defense posture, not source-level
 * vulnerabilities (already covered by Code Security, Layer 3) or
 * build-time supply chain risk (Build Security, Layer 4).
 */
/**
 * Final decision returned by the module. Same vocabulary as Layers
 * 3-5: no LLM at this stage, so no RETRY.
 */
export type RuntimeSecurityStatus = "PASS" | "CLEANED" | "BLOCKED";
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type RuntimeViolationCategory = "MISSING_RATE_LIMIT" | "MISSING_SECURITY_HEADER" | "ERROR_DETAIL_LEAKAGE" | "MISSING_PAYLOAD_LIMIT" | "MISSING_PROCESS_RESILIENCE";
export interface RuntimeViolation {
    category: RuntimeViolationCategory;
    severity: Severity;
    detail: string;
    location?: string;
    autoFixed: boolean;
}
export interface ProjectFile {
    path: string;
    content: string;
}
export type ProjectSensitivity = "LOW" | "MEDIUM" | "HIGH";
export interface ProjectContext {
    projectId: string;
    projectType: string;
    sensitivity: ProjectSensitivity;
}
export interface RuntimeSecurityInput {
    files: ProjectFile[];
    projectContext: ProjectContext;
}
export interface RuntimeSecurityReport {
    title: "Runtime Security Report";
    riskScore: number;
    decision: RuntimeSecurityStatus;
    violations: RuntimeViolation[];
    recommendations: string[];
    generatedAt: string;
}
export interface RuntimeSecurityOutput {
    status: RuntimeSecurityStatus;
    riskScore: number;
    sanitizedFiles: ProjectFile[];
    violations: RuntimeViolation[];
    recommendations: string[];
    executionTimeMs: number;
    securityReport: RuntimeSecurityReport;
}
