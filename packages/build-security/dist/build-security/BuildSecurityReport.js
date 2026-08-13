"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildSecurityReport = void 0;
class BuildSecurityReport {
    generate(data) {
        const lines = [];
        lines.push('Build Security Report');
        lines.push('======================');
        lines.push(`Project: ${data.projectId}`);
        lines.push(`Decision: ${data.status}`);
        lines.push(`Risk Score: ${data.riskScore}/100`);
        lines.push(`Execution Time: ${data.executionTime}ms`);
        lines.push('');
        if (data.violations.length === 0) {
            lines.push('No supply-chain or build-time issues detected.');
        }
        else {
            lines.push(`Detected Issues (${data.violations.length}):`);
            data.violations
                .slice()
                .sort((a, b) => severityRank(b.severity) - severityRank(a.severity))
                .forEach((v, i) => {
                lines.push(`${i + 1}. [${v.severity}] (${v.scanner}) ${v.message}`);
                if (v.filePath)
                    lines.push(`   File: ${v.filePath}`);
                lines.push(`   Recommendation: ${v.recommendation}`);
            });
        }
        lines.push('');
        lines.push('Recommendations:');
        if (data.recommendations.length === 0) {
            lines.push('- None.');
        }
        else {
            data.recommendations.forEach((r) => lines.push(`- ${r}`));
        }
        return lines.join('\n');
    }
}
exports.BuildSecurityReport = BuildSecurityReport;
function severityRank(severity) {
    switch (severity) {
        case 'CRITICAL':
            return 4;
        case 'HIGH':
            return 3;
        case 'MEDIUM':
            return 2;
        default:
            return 1;
    }
}
