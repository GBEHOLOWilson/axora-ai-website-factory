"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuntimeSecurityService = void 0;
/**
 * RuntimeSecurityService.ts
 *
 * Orchestrator for Layer 7. Every scanner is injected — the service
 * itself never instantiates a scanner directly — so the set of checks
 * can be extended or reordered without touching this file, and every
 * dependency is fully mockable in tests.
 *
 * Decision logic, corrected from the bug found in Layer 5 (Image
 * Security) and re-verified for Layer 6 (Deployment Compatibility):
 * the service NEVER blocks purely because the aggregated risk score
 * crosses the policy threshold before cleanup has been attempted. It
 * always runs scan -> clean -> re-scan first. Only a violation that is
 * still present after cleanup and that the policy considers
 * non-fixable can produce BLOCKED.
 */
class RuntimeSecurityService {
    scanners;
    policy;
    riskScore;
    logger;
    reportBuilder;
    constructor(scanners, policy, riskScore, logger, reportBuilder) {
        this.scanners = scanners;
        this.policy = policy;
        this.riskScore = riskScore;
        this.logger = logger;
        this.reportBuilder = reportBuilder;
    }
    run(input) {
        const startedAt = process.hrtime.bigint();
        const initialViolations = this.scanAll(input.files, input);
        if (initialViolations.length === 0) {
            return this.finalize(input, input.files, [], [], "PASS", startedAt);
        }
        const cleanedFiles = this.cleanAll(input.files);
        const remainingViolations = this.scanAll(cleanedFiles, input);
        const blockingViolations = remainingViolations.filter((violation) => this.policy.blocksDespiteBeingUnfixed(violation));
        // Reporting record: every category still present after cleanup is
        // reported as-is (still needs attention); every category that
        // disappeared was fully resolved by clean() and is kept in the
        // report — marked autoFixed — rather than silently dropped. The
        // ITNET DevSecOps guide is explicit that scan reports must survive
        // as proof of what was found and corrected, not just what remains.
        const remainingCategories = new Set(remainingViolations.map((violation) => violation.category));
        const resolvedViolations = initialViolations
            .filter((violation) => !remainingCategories.has(violation.category))
            .map((violation) => ({ ...violation, autoFixed: true }));
        const reportedViolations = [...remainingViolations, ...resolvedViolations];
        // The risk score reflects the CURRENT (post-cleanup) state of the
        // project, not its pre-fix state — otherwise a fully-resolved
        // report would still show an alarming score for problems that no
        // longer exist in the artifact being deployed.
        if (blockingViolations.length > 0) {
            return this.finalize(input, cleanedFiles, reportedViolations, remainingViolations, "BLOCKED", startedAt);
        }
        const status = "CLEANED";
        return this.finalize(input, cleanedFiles, reportedViolations, remainingViolations, status, startedAt);
    }
    scanAll(files, input) {
        return this.scanners.flatMap((scanner) => scanner.scan({ files, projectContext: input.projectContext }));
    }
    cleanAll(files) {
        return this.scanners.reduce((currentFiles, scanner) => scanner.clean(currentFiles), files);
    }
    finalize(input, files, reportedViolations, residualViolations, status, startedAt) {
        const score = this.riskScore.compute(residualViolations);
        const report = this.reportBuilder.build(score, status, reportedViolations);
        const executionTimeMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
        this.logger.log(input.projectContext.projectId, score, reportedViolations, status, executionTimeMs);
        return {
            status,
            riskScore: score,
            sanitizedFiles: files,
            violations: reportedViolations,
            recommendations: report.recommendations,
            executionTimeMs,
            securityReport: report,
        };
    }
}
exports.RuntimeSecurityService = RuntimeSecurityService;
