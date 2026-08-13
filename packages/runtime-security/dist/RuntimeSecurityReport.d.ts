import { RuntimeSecurityReport, RuntimeSecurityStatus, RuntimeViolation } from "./types";
/**
 * RuntimeSecurityReport.ts
 *
 * Turns raw violations into the renderable report returned to the
 * caller. Recommendations are derived per-category, same pattern as
 * Layers 4-6.
 */
export declare class RuntimeSecurityReportBuilder {
    build(riskScore: number, decision: RuntimeSecurityStatus, violations: RuntimeViolation[]): RuntimeSecurityReport;
    private buildRecommendations;
}
