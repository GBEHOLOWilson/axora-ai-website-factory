"use strict";
/**
 * CodeSecurityReport.ts
 *
 * Turns a decision + violation list into the structured report attached
 * to every CodeSecurityResult — the artifact a team would show as proof
 * this pipeline actually runs (same "keep a simple proof" principle
 * from the DevSecOps guide this platform follows).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeSecurityReport = void 0;
class CodeSecurityReport {
    generate(decision, riskScore, violations, recommendations) {
        return {
            title: "Code Security Report",
            generatedAt: new Date().toISOString(),
            decision,
            riskScore,
            violations,
            recommendations,
        };
    }
}
exports.CodeSecurityReport = CodeSecurityReport;
