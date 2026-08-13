/**
 * ImageSecurityReport.ts
 *
 * Single responsibility: assemble the structured, human-presentable
 * report attached to every ImageSecurityResultDto, and derive
 * actionable recommendations from the violations found.
 */
import { IImageSecurityReport } from "./interfaces";
import { ImageSecurityReportDto, ImageSecurityStatus, ImageViolationDto, RiskLevel } from "./types/ImageSecurityTypes";
export declare class ImageSecurityReport implements IImageSecurityReport {
    generate(violations: ImageViolationDto[], riskScore: number, riskLevel: RiskLevel, decision: ImageSecurityStatus): ImageSecurityReportDto;
    private buildRecommendations;
}
