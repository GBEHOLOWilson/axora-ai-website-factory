/**
 * ImageSecurityTypes.ts
 *
 * Shared enums, DTOs and value objects for the Image Security module.
 * Single responsibility: type definitions only.
 *
 * Scope note (documented here so it travels with the types): this
 * layer performs STATIC analysis of the Dockerfile only. It does not
 * scan a built image's OS layers/packages the way a real Trivy run
 * would — that requires a Docker daemon and network access, neither
 * of which is available in this hackathon sandbox. This is a
 * deliberate scope choice, not an oversight; see README "Scope".
 */
/** Final decision returned by the Image Security pipeline. No RETRY:
 *  there is no LLM left to ask for a new generation at this stage. */
export declare enum ImageSecurityStatus {
    PASS = "PASS",
    CLEANED = "CLEANED",
    BLOCKED = "BLOCKED"
}
/** Human-readable risk bands derived from the numeric risk score. */
export declare enum RiskLevel {
    SAFE = "SAFE",// 0-20
    LOW = "LOW",// 21-40
    MEDIUM = "MEDIUM",// 41-60
    HIGH = "HIGH",// 61-80
    CRITICAL = "CRITICAL"
}
/** Violation taxonomy detected in a Dockerfile. */
export declare enum ImageViolationCategory {
    UNPINNED_BASE_IMAGE = "UNPINNED_BASE_IMAGE",
    UNOFFICIAL_BASE_IMAGE = "UNOFFICIAL_BASE_IMAGE",
    ROOT_USER = "ROOT_USER",
    MISSING_MULTISTAGE_BUILD = "MISSING_MULTISTAGE_BUILD",
    MISSING_HEALTHCHECK = "MISSING_HEALTHCHECK",
    ADD_INSTEAD_OF_COPY = "ADD_INSTEAD_OF_COPY",
    SECRET_IN_LAYER = "SECRET_IN_LAYER",
    UNNECESSARY_EXPOSED_PORT = "UNNECESSARY_EXPOSED_PORT"
}
/** Security policy level attached to a project (mirrors Layers 1-4). */
export declare enum ImagePolicyLevel {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH"
}
/** The single artifact this layer analyses. */
export interface DockerfileDto {
    content: string;
}
/** A single detected problem, with enough detail to explain and — sometimes — to clean it. */
export interface ImageViolationDto {
    category: ImageViolationCategory;
    detail: string;
    severity: number;
    cleanable: boolean;
    location: string;
}
/** Everything the Image Security module needs to evaluate a Dockerfile. */
export interface ImageSecurityContextDto {
    dockerfile: DockerfileDto;
    projectId: string;
    projectType: string;
    securityPolicy: ImagePolicyLevel;
}
/** Thresholds resolved from an ImagePolicyLevel. */
export interface ImagePolicyThresholdsDto {
    cleanThreshold: number;
    blockThreshold: number;
}
/** Structured, human-presentable report of an Image Security decision. */
export interface ImageSecurityReportDto {
    timestamp: string;
    riskScore: number;
    riskLevel: RiskLevel;
    violations: ImageViolationDto[];
    decision: ImageSecurityStatus;
    recommendations: string[];
}
/** Full result returned by ImageSecurityService.evaluate(). */
export interface ImageSecurityResultDto {
    status: ImageSecurityStatus;
    riskScore: number;
    riskLevel: RiskLevel;
    sanitizedDockerfile: string | null;
    violations: ImageViolationDto[];
    recommendations: string[];
    executionTimeMs: number;
    securityReport: ImageSecurityReportDto;
}
/** Entry written by the ImageSecurityLogger for every evaluation. */
export interface ImageSecurityLogEntryDto {
    timestamp: string;
    projectId: string;
    riskScore: number;
    violations: ImageViolationCategory[];
    decision: ImageSecurityStatus;
    executionTimeMs: number;
}
