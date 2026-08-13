"use strict";
/**
 * OutputReport.ts
 *
 * Turns a decision + violation list into the structured report attached
 * to every ValidationResult. This is what gets shown to a developer (or
 * printed as CI pipeline evidence) — the same "keep a simple proof"
 * principle from the DevSecOps guide this platform follows.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutputReport = void 0;
class OutputReport {
    generate(decision, riskScore, violations, recommendations) {
        return {
            title: "AI Output Validation Report",
            generatedAt: new Date().toISOString(),
            decision,
            riskScore,
            violations,
            recommendations,
        };
    }
}
exports.OutputReport = OutputReport;
