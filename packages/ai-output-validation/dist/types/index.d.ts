/**
 * types/index.ts
 *
 * Shared type definitions for the AI Output Validation module (Security
 * Engine — Layer 2). These types implement the same "Common Security
 * Contract" used by Layer 1 (Prompt Security) so both modules stay
 * interchangeable inside the Security Engine orchestrator:
 *
 *   status | riskScore | warnings/violations | recommendations | executionTime
 */
/** Final decision returned by the module for a given LLM output. */
export type OutputStatus = "PASS" | "CLEANED" | "RETRY" | "BLOCKED";
/** Severity scale used to weight every detected violation. */
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
/** Strictness profile requested by the caller for this project. */
export type SecurityPolicyLevel = "LOW" | "MEDIUM" | "HIGH";
/** Every category of problem this module is able to detect. */
export type ViolationCategory = "SCHEMA_INVALID" | "INLINE_SCRIPT" | "INLINE_EVENT_HANDLER" | "EVAL_USAGE" | "DANGEROUS_IFRAME" | "HARDCODED_SECRET" | "SYSTEM_PROMPT_LEAK" | "HALLUCINATED_DEPENDENCY" | "BROKEN_FILE_REFERENCE" | "OVERSIZED_OUTPUT";
/**
 * A single detected problem.
 * `cleanable` tells the orchestrator whether this violation can be
 * auto-repaired (see ContentSecurityScanner/SecretScanner) or whether its
 * mere presence forces a BLOCKED decision.
 */
export interface Violation {
    category: ViolationCategory;
    severity: Severity;
    detail: string;
    location?: string;
    cleanable: boolean;
}
/** One generated project file, as produced by the LLM. */
export interface GeneratedFile {
    path: string;
    content: string;
}
/**
 * The shape every LLM output is expected to conform to before it can
 * become a real project on disk. This is the *default* schema used when
 * the caller does not supply a more specific `expectedSchema`.
 */
export interface GeneratedProjectOutput {
    files: GeneratedFile[];
    dependencies: string[];
    meta?: Record<string, unknown>;
}
/**
 * A minimal, dependency-free schema descriptor. Callers can supply a
 * stricter schema per generation step (e.g. "single section" vs
 * "full site") without pulling in a validation library. See
 * SchemaValidator.ts for how this is interpreted.
 */
export interface OutputSchema {
    /** Human-readable name, surfaces in violation details and logs. */
    name: string;
    /** Returns a list of human-readable errors; empty array = valid. */
    validate: (value: unknown) => string[];
}
/** Context describing the project this output belongs to. */
export interface ProjectContext {
    projectId: string;
    projectType: string;
    sector?: string;
    securityPolicyLevel: SecurityPolicyLevel;
}
/** Input contract for AIOutputValidationService.validate(). */
export interface ValidationInput {
    rawOutput: unknown;
    expectedSchema?: OutputSchema;
    projectContext: ProjectContext;
    retryCount: number;
    maxRetries: number;
}
/** Structured, human-readable report attached to every result. */
export interface SecurityReport {
    title: string;
    generatedAt: string;
    decision: OutputStatus;
    riskScore: number;
    violations: Violation[];
    recommendations: string[];
}
/** Output contract for AIOutputValidationService.validate(). */
export interface ValidationResult {
    status: OutputStatus;
    riskScore: number;
    sanitizedOutput: unknown;
    violations: Violation[];
    recommendations: string[];
    executionTime: string;
    securityReport: SecurityReport;
}
/** Per-policy-level thresholds, resolved by OutputPolicy. */
export interface PolicyConfig {
    level: SecurityPolicyLevel;
    /** riskScore at or above this value forces BLOCKED. */
    blockThreshold: number;
    /** Maximum accepted size (bytes) of the serialized output. */
    maxOutputSizeBytes: number;
    /** Iframes must declare a sandbox attribute to be tolerated at all. */
    requireIframeSandbox: boolean;
    /** Package names considered safe without an external registry lookup. */
    dependencyAllowlist: readonly string[];
}
/** Result shared by every individual validator/scanner. */
export interface StepResult {
    violations: Violation[];
    /** Output after this step's cleaning attempt (identity if nothing to clean). */
    output: unknown;
}
/** Single structured log entry written by OutputLogger. */
export interface OutputLogEntry {
    timestamp: string;
    projectId: string;
    retryCount: number;
    riskScore: number;
    violationCount: number;
    decision: OutputStatus;
    executionTime: string;
}
