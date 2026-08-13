"use strict";
/**
 * DeploymentReport.ts
 *
 * Turns a decision + violation list into the structured readiness
 * report attached to every result — what a team (or a hackathon jury)
 * would look at as proof the compatibility check actually ran.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeploymentReport = void 0;
class DeploymentReport {
    generate(decision, readinessScore, violations, recommendations) {
        return {
            title: "Deployment Readiness Report",
            generatedAt: new Date().toISOString(),
            decision,
            readinessScore,
            violations,
            recommendations,
        };
    }
}
exports.DeploymentReport = DeploymentReport;
