import type { InfraAssuranceReportData } from "./types/index.js";
import type { IInfraAssuranceReportRenderer } from "./interfaces/index.js";

export class InfrastructureAssuranceReport implements IInfraAssuranceReportRenderer {
  render(data: InfraAssuranceReportData): string {
    const lines: string[] = [];
    lines.push(`${data.title}`);
    lines.push(`Projet : ${data.projectId}`);
    lines.push(`Décision : ${data.status}`);
    lines.push(`Score de risque : ${data.riskScore}/100`);
    lines.push(`Violations : ${data.violations.length}`);
    for (const v of data.violations) {
      lines.push(`  - [${v.severity}] ${v.category}: ${v.detail}${v.fixed ? " (corrigé automatiquement)" : ""}`);
    }
    lines.push(`Recommandations :`);
    for (const r of data.recommendations) {
      lines.push(`  - ${r}`);
    }
    return lines.join("\n");
  }
}
