/**
 * Shared types for the Security Assessment Report layer (Layer 8 — the final aggregator
 * of the Security Engine). This layer performs no scanning of its own: it consumes the
 * seven outputs already produced by Layers 1-7 (each conforming to the Common Security
 * Contract: status / riskScore|readinessScore / violations / recommendations /
 * executionTime / securityReport) and produces a single GO / GO_WITH_WARNINGS / NO_GO
 * verdict for the pitch and for deployment.
 */
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
/** The seven upstream layers this aggregator can receive results from. */
export type LayerName = "PromptSecurity" | "AIOutputValidation" | "CodeSecurity" | "BuildSecurity" | "ImageSecurity" | "DeploymentCompatibility" | "RuntimeSecurity";
/**
 * Status vocabulary across all seven layers. RETRY only ever originates from
 * AIOutputValidation; by the time a result reaches Layer 8 it must have resolved to
 * PASS/CLEANED/BLOCKED. An unresolved RETRY reaching this layer is treated as BLOCKED —
 * it means the upstream pipeline never concluded, which is not a safe default to wave through.
 */
export type LayerStatus = "PASS" | "CLEANED" | "BLOCKED" | "RETRY";
/**
 * Six of the seven layers report a riskScore (0-100, higher = more dangerous).
 * DeploymentCompatibility (Layer 6) instead reports a readinessScore (0-100,
 * higher = better prepared). ScoreNormalizer is the only place allowed to convert
 * between the two; every other module in this layer only ever sees "risk".
 */
export type ScoreKind = "RISK" | "READINESS";
export interface LayerViolation {
    readonly category: string;
    readonly severity: Severity;
    readonly detail: string;
    readonly autoFixable: boolean;
    /** True once the upstream layer actually applied a fix. Absent/false = still outstanding. */
    readonly fixed?: boolean;
}
/**
 * Raw result as received from one of the seven upstream layers, already conforming
 * to their own Common Security Contract. This is the *input* shape to Layer 8.
 */
export interface UpstreamLayerResult {
    readonly layer: LayerName;
    readonly status: LayerStatus;
    readonly scoreKind: ScoreKind;
    /** Meaning depends on scoreKind: risk score if RISK, readiness score if READINESS. */
    readonly score: number;
    readonly violations: LayerViolation[];
    readonly recommendations: string[];
    /** As produced upstream, e.g. "38ms" — parsed by this layer, never re-derived. */
    readonly executionTime: string;
}
/**
 * A single layer's contribution after normalization, i.e. always expressed as risk
 * (0-100, higher = worse), regardless of the upstream scoreKind.
 */
export interface NormalizedLayerResult {
    readonly layer: LayerName;
    readonly status: LayerStatus;
    readonly rawScore: number;
    readonly scoreKind: ScoreKind;
    readonly normalizedRisk: number;
    readonly weight: number;
    readonly weightedRisk: number;
}
export type Verdict = "GO" | "GO_WITH_WARNINGS" | "NO_GO";
export interface TimelineEntry {
    readonly layer: LayerName;
    readonly status: LayerStatus;
    readonly violationsFound: number;
    readonly violationsAutoFixed: number;
    readonly violationsRemaining: number;
    readonly summary: string;
}
export interface SecurityAssessmentReportData {
    readonly title: "Security Assessment Report";
    readonly projectId: string;
    readonly verdict: Verdict;
    readonly globalRiskScore: number;
    readonly blockingLayers: LayerName[];
    readonly totalViolations: number;
    readonly autoFixedCount: number;
    readonly remainingCount: number;
    readonly timeline: TimelineEntry[];
    readonly generatedAt: string;
}
export interface SecurityAssessmentContext {
    readonly projectId: string;
    readonly projectType: string;
    readonly sector: string;
}
export interface SecurityAssessmentInput {
    readonly layerResults: UpstreamLayerResult[];
    readonly context: SecurityAssessmentContext;
}
/** Per-layer summary as exposed in the final output (mirrors the spec's sample JSON). */
export interface LayerResultSummary {
    readonly layer: LayerName;
    readonly status: LayerStatus;
    readonly score: number;
    readonly scoreKind: ScoreKind;
    /** Only present for layers normalized from a READINESS score (i.e. DeploymentCompatibility). */
    readonly normalizedRisk?: number;
}
export interface SecurityAssessmentResult {
    readonly verdict: Verdict;
    readonly globalRiskScore: number;
    readonly layerResults: LayerResultSummary[];
    readonly blockingLayers: LayerName[];
    readonly totalViolations: number;
    readonly autoFixedCount: number;
    readonly remainingCount: number;
    readonly timeline: TimelineEntry[];
    readonly executionTimeMs: number;
    readonly report: SecurityAssessmentReportData;
    readonly reportMarkdown: string;
}
