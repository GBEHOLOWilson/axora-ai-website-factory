"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssessmentReportRenderer = void 0;
/**
 * AssessmentReportRenderer — single responsibility: turn the structured report data into
 * a Markdown document suitable for a pitch appendix or a coach review. The JSON form is
 * simply the SecurityAssessmentReportData object itself (see SecurityAssessmentService) —
 * no separate renderer is needed for that; only presentation formats need one.
 */
class AssessmentReportRenderer {
    renderMarkdown(data) {
        const lines = [];
        lines.push(`# ${data.title}`);
        lines.push("");
        lines.push(`**Projet :** ${data.projectId}`);
        lines.push(`**Généré le :** ${data.generatedAt}`);
        lines.push("");
        lines.push(`## Verdict : ${data.verdict}`);
        lines.push("");
        lines.push(`- Score de risque global : **${data.globalRiskScore}/100**`);
        lines.push(`- Violations totales (toutes couches) : ${data.totalViolations}`);
        lines.push(`- Corrigées automatiquement : ${data.autoFixedCount}`);
        lines.push(`- Encore en attente : ${data.remainingCount}`);
        if (data.blockingLayers.length > 0) {
            lines.push(`- Couche(s) bloquante(s) : ${data.blockingLayers.join(", ")}`);
        }
        else {
            lines.push(`- Aucune couche bloquante`);
        }
        lines.push("");
        lines.push(`## Chronologie par couche`);
        lines.push("");
        for (const entry of data.timeline) {
            lines.push(`- **${entry.layer}** (${entry.status}) — ${entry.summary}`);
        }
        lines.push("");
        return lines.join("\n");
    }
}
exports.AssessmentReportRenderer = AssessmentReportRenderer;
