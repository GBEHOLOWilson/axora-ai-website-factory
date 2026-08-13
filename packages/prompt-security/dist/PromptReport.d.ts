/**
 * PromptReport.ts
 *
 * Single responsibility: assemble the structured, human-presentable
 * report attached to every PromptSecurityResultDto, and derive
 * user-facing recommendations from the detected threats.
 */
import { IPromptReport } from "./interfaces";
import { DetectedThreatDto, PromptSecurityReportDto, RiskLevel, SecurityStatus } from "./types/PromptSecurityTypes";
export declare class PromptReport implements IPromptReport {
    generate(threats: DetectedThreatDto[], riskScore: number, riskLevel: RiskLevel, decision: SecurityStatus): PromptSecurityReportDto;
    private buildRecommendations;
}
