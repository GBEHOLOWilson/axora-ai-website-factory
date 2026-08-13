/**
 * interfaces/index.ts
 *
 * Contracts for every component of the Image Security module. Every
 * collaborator is consumed through its interface, never through a
 * concrete class — keeps ImageSecurityService fully unit-testable.
 *
 * Only scanners that can safely rewrite the Dockerfile expose
 * `sanitize()` (DockerfileLintScanner, BaseImageScanner,
 * ExposedPortScanner). LayerSecretScanner deliberately does not: per
 * the layer's decision table, a secret found in a layer instruction
 * always forces BLOCKED, never CLEANED — see LayerSecretScanner.ts.
 */

import {
  DockerfileDto,
  ImagePolicyLevel,
  ImagePolicyThresholdsDto,
  ImageSecurityContextDto,
  ImageSecurityLogEntryDto,
  ImageSecurityReportDto,
  ImageSecurityResultDto,
  ImageSecurityStatus,
  ImageViolationDto,
  RiskLevel,
} from "../types/ImageSecurityTypes";

export interface IDockerfileLintScanner {
  scan(dockerfile: DockerfileDto): ImageViolationDto[];
  sanitize(dockerfile: DockerfileDto, violations: ImageViolationDto[]): DockerfileDto;
}

export interface IBaseImageScanner {
  scan(dockerfile: DockerfileDto): ImageViolationDto[];
  sanitize(dockerfile: DockerfileDto, violations: ImageViolationDto[]): DockerfileDto;
}

export interface ILayerSecretScanner {
  scan(dockerfile: DockerfileDto): ImageViolationDto[];
}

export interface IExposedPortScanner {
  scan(dockerfile: DockerfileDto): ImageViolationDto[];
  sanitize(dockerfile: DockerfileDto, violations: ImageViolationDto[]): DockerfileDto;
}

/** Resolves score thresholds for a given policy level. */
export interface IImageSecurityPolicy {
  getThresholds(policy: ImagePolicyLevel): ImagePolicyThresholdsDto;
}

/** Persists an audit trail of every Image Security decision. */
export interface IImageSecurityLogger {
  log(entry: ImageSecurityLogEntryDto): void;
}

/** Builds the human-readable security report attached to every result. */
export interface IImageSecurityReport {
  generate(
    violations: ImageViolationDto[],
    riskScore: number,
    riskLevel: RiskLevel,
    decision: ImageSecurityStatus,
  ): ImageSecurityReportDto;
}

/** Public contract of the orchestrating service. This is the only entry point. */
export interface IImageSecurityService {
  evaluate(context: ImageSecurityContextDto): Promise<ImageSecurityResultDto>;
}
