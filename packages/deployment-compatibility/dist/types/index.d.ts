/**
 * types/index.ts
 *
 * Shared types for the Deployment Compatibility Engine (Security Engine
 * — Layer 6). Same Common Contract shape as Layers 1-5 (status / score /
 * violations / recommendations / executionTime / report), so this module
 * stays interchangeable inside the Security Engine orchestrator.
 *
 * ONE DELIBERATE DIFFERENCE, DOCUMENTED HERE SO IT IS NEVER MISREAD:
 * every earlier layer computes a `riskScore` where HIGHER = MORE
 * DANGEROUS. This layer computes a `readinessScore` where HIGHER = MORE
 * READY TO DEPLOY. The question this layer answers isn't "is this
 * dangerous?" — it's "will this actually run once deployed?". Inverting
 * the polarity keeps the number intuitive for its own domain (a 95%
 * readiness score reads naturally as "almost ready"), at the cost of
 * requiring the reader to remember the direction flips here. See
 * `calculateReadinessScore` in DeploymentCompatibilityService.ts for the
 * inverted formula, mirrored directly from the risk-score algorithm used
 * everywhere else.
 */
export type DeploymentStatus = "READY" | "FIXABLE" | "NOT_READY";
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type WayhostOffer = "static" | "ssr" | "container";
export type DeploymentViolationCategory = "NODE_VERSION_UNSUPPORTED" | "MISSING_ENV_VAR" | "MISSING_BUILD_SCRIPT" | "MISSING_START_SCRIPT" | "BROKEN_ASSET_REFERENCE" | "PORT_MISMATCH" | "EXPORT_MODE_MISMATCH";
export interface DeploymentViolation {
    category: DeploymentViolationCategory;
    severity: Severity;
    detail: string;
    location: string;
    /**
     * Whether this specific issue can be safely auto-corrected before
     * deployment. NOT_READY is only ever triggered by a violation that is
     * BOTH `fixable: false` AND severity MEDIUM or above — a LOW-severity
     * non-fixable finding is informational only. See the orchestrator's
     * decision logic and its README section for why aggregate score alone
     * must never gate this layer's decision (that was Layer 5's bug).
     */
    fixable: boolean;
}
export interface GeneratedFile {
    path: string;
    content: string;
}
export interface PackageJsonLike {
    name?: string;
    version?: string;
    engines?: {
        node?: string;
    };
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
}
export interface DeploymentProject {
    files: GeneratedFile[];
    packageJson: PackageJsonLike;
}
export interface ProjectContext {
    projectId: string;
    projectType: string;
}
export interface DeploymentCompatibilityInput {
    project: DeploymentProject;
    declaredPort: number;
    wayhostOffer: WayhostOffer;
    /** Node.js major versions Wayhost's runtime currently supports, e.g. [18, 20, 22]. */
    supportedNodeVersions: number[];
    projectContext: ProjectContext;
}
export interface ReadinessReport {
    title: string;
    generatedAt: string;
    decision: DeploymentStatus;
    readinessScore: number;
    violations: DeploymentViolation[];
    recommendations: string[];
}
export interface DeploymentCompatibilityResult {
    status: DeploymentStatus;
    readinessScore: number;
    sanitizedProject: DeploymentProject | null;
    violations: DeploymentViolation[];
    recommendations: string[];
    executionTime: string;
    readinessReport: ReadinessReport;
}
export interface DeploymentPolicyConfig {
    /** Expected listening port for a given Wayhost offer, or null if the offer runs no long-lived server (e.g. static). */
    expectedPortByOffer: Record<WayhostOffer, number | null>;
}
export interface StepResult {
    violations: DeploymentViolation[];
    project: DeploymentProject;
}
export interface DeploymentLogEntry {
    timestamp: string;
    projectId: string;
    readinessScore: number;
    violationCount: number;
    decision: DeploymentStatus;
    executionTime: string;
}
