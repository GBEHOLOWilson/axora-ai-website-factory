"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildSecurityService = void 0;
const BuildScriptScanner_1 = require("./BuildScriptScanner");
const BuildSecurityUtils_1 = require("./BuildSecurityUtils");
const BuildSecurityLogger_1 = require("./BuildSecurityLogger");
const BuildSecurityPolicy_1 = require("./BuildSecurityPolicy");
const BuildSecurityReport_1 = require("./BuildSecurityReport");
const ClientSecretExposureScanner_1 = require("./ClientSecretExposureScanner");
const DependencyVulnerabilityScanner_1 = require("./DependencyVulnerabilityScanner");
const LockfileIntegrityScanner_1 = require("./LockfileIntegrityScanner");
const SupplyChainScriptScanner_1 = require("./SupplyChainScriptScanner");
/**
 * Layer 4 orchestrator: Build Security.
 *
 * Code Security (code source audité)
 *    ↓
 * Build Security  ← you are here
 *    ↓
 * Image Security (Docker/Trivy)
 *
 * Runs every scanner independently (each has a single responsibility), merges their violations,
 * asks the policy for a PASS/CLEANED/BLOCKED decision, logs the run, and produces a report.
 * Scanners are injected so each can be unit-tested in isolation and swapped (e.g. a real
 * OSV.dev-backed DependencyVulnerabilityScanner in production) without touching this class.
 */
class BuildSecurityService {
    constructor(scanners, policy = new BuildSecurityPolicy_1.BuildSecurityPolicy(), logger = new BuildSecurityLogger_1.BuildSecurityLogger(), report = new BuildSecurityReport_1.BuildSecurityReport()) {
        this.policy = policy;
        this.logger = logger;
        this.report = report;
        this.scanners = scanners ?? [
            new DependencyVulnerabilityScanner_1.DependencyVulnerabilityScanner(),
            new SupplyChainScriptScanner_1.SupplyChainScriptScanner(),
            new ClientSecretExposureScanner_1.ClientSecretExposureScanner(),
            new BuildScriptScanner_1.BuildScriptScanner(),
            new LockfileIntegrityScanner_1.LockfileIntegrityScanner(),
        ];
    }
    analyze(input) {
        const start = Date.now();
        const violations = this.scanners.flatMap((scanner) => scanner.scan(input.files, input.projectContext, input.lockfiles).violations);
        const status = this.policy.computeStatus(violations, input.securityPolicy);
        const riskScore = (0, BuildSecurityUtils_1.computeRiskScore)(violations);
        const recommendations = this.buildRecommendations(violations);
        const executionTime = Date.now() - start;
        const securityReport = this.report.generate({
            status,
            riskScore,
            violations,
            recommendations,
            executionTime,
            projectId: input.projectContext.projectId,
        });
        this.logger.log({
            timestamp: new Date().toISOString(),
            userId: input.projectContext.userId,
            projectId: input.projectContext.projectId,
            riskScore,
            detectedViolations: violations.length,
            decision: status,
            executionDuration: executionTime,
        });
        return {
            status,
            riskScore,
            violations,
            recommendations,
            executionTime,
            securityReport,
        };
    }
    buildRecommendations(violations) {
        const unique = new Map();
        violations.forEach((v) => unique.set(`${v.scanner}:${v.recommendation}`, v.recommendation));
        return Array.from(unique.values());
    }
}
exports.BuildSecurityService = BuildSecurityService;
