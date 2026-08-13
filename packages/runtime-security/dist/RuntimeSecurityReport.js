"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuntimeSecurityReportBuilder = void 0;
/**
 * RuntimeSecurityReport.ts
 *
 * Turns raw violations into the renderable report returned to the
 * caller. Recommendations are derived per-category, same pattern as
 * Layers 4-6.
 */
class RuntimeSecurityReportBuilder {
    build(riskScore, decision, violations) {
        return {
            title: "Runtime Security Report",
            riskScore,
            decision,
            violations,
            recommendations: this.buildRecommendations(violations),
            generatedAt: new Date().toISOString(),
        };
    }
    buildRecommendations(violations) {
        const recommendations = new Set();
        for (const violation of violations) {
            switch (violation.category) {
                case "MISSING_RATE_LIMIT":
                    recommendations.add("Register a rate limiting plugin (e.g. @fastify/rate-limit) and tune it for expected traffic.");
                    break;
                case "MISSING_SECURITY_HEADER":
                    recommendations.add("Baseline security headers were injected automatically via an onSend hook — review and adjust the CSP policy for your actual asset origins.");
                    break;
                case "ERROR_DETAIL_LEAKAGE":
                    recommendations.add("Error responses were rewritten to a generic message — verify the original error is still captured by server-side logging.");
                    break;
                case "MISSING_PAYLOAD_LIMIT":
                    recommendations.add("An explicit bodyLimit was added — adjust the value if your endpoints legitimately need larger payloads.");
                    break;
                case "MISSING_PROCESS_RESILIENCE":
                    recommendations.add("Global process error handlers were added — review the exit/restart behavior against your process manager (e.g. PM2, Docker restart policy).");
                    break;
            }
        }
        if (recommendations.size === 0) {
            recommendations.add("No action required — the runtime defense posture passed every check.");
        }
        return Array.from(recommendations);
    }
}
exports.RuntimeSecurityReportBuilder = RuntimeSecurityReportBuilder;
