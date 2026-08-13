"use strict";
/**
 * CodeSecurityService.ts
 *
 * Orchestrator and single entry point for Layer 3 of the Security
 * Engine. Runs after the Project Builder has assembled real files, and
 * before Build Security (Layer 4) packages anything.
 *
 * Pipeline:
 *   XSS Scan → Injection Scan → Crypto Weakness Scan → Secret Scan (2nd pass)
 *   → Config Security Scan → Prototype Pollution Scan → decide
 *
 * Only 3 outcomes here (no RETRY): there is no LLM to ask for a new
 * generation at this stage — the project already exists as files.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeSecurityService = void 0;
const SEVERITY_BASE_SCORE = {
    LOW: 15,
    MEDIUM: 40,
    HIGH: 65,
    CRITICAL: 90,
};
/** Same scoring philosophy as Layers 1 and 2. */
function calculateRiskScore(violations) {
    if (violations.length === 0)
        return 0;
    const scores = violations.map((v) => SEVERITY_BASE_SCORE[v.severity]).sort((a, b) => b - a);
    const [highest, ...rest] = scores;
    const secondaryContribution = rest.reduce((sum, s) => sum + s * 0.15, 0);
    return Math.min(100, Math.round((highest ?? 0) + secondaryContribution));
}
const RECOMMENDATION_BY_CATEGORY = {
    XSS_DANGEROUS_HTML: "Sanitize the HTML with a library such as DOMPurify before passing it to dangerouslySetInnerHTML, or avoid it entirely.",
    SQL_INJECTION: "Rewrite the query using parameterized statements / a query builder instead of string interpolation.",
    COMMAND_INJECTION: "Avoid building shell commands from dynamic input; use an argument array API and an allowlist of permitted commands.",
    PATH_TRAVERSAL: "Normalize and validate the path against an allowlist (e.g. path.resolve + a base-directory check) before any filesystem call.",
    WEAK_RANDOM: "Use crypto.randomUUID() or crypto.randomBytes() for anything security-sensitive.",
    WEAK_HASH: "Use SHA-256+ for integrity checks, and a dedicated password hashing function (bcrypt/argon2) for credentials.",
    HARDCODED_SECRET: "Move redacted secrets to environment variables managed outside generated code.",
    CORS_WILDCARD: "Replace the placeholder trusted origin with your real deployed origin(s).",
    INSECURE_COOKIE: "Review the auto-added cookie flags and adjust sameSite policy if cross-site requests are legitimately required.",
    PROTOTYPE_POLLUTION: "Validate incoming keys against an explicit allowlist, or use Object.create(null) / a Map instead of merging directly.",
};
function buildRecommendations(violations) {
    const recommendations = new Set();
    for (const v of violations) {
        recommendations.add(RECOMMENDATION_BY_CATEGORY[v.category]);
    }
    return Array.from(recommendations);
}
class CodeSecurityService {
    xssScanner;
    injectionScanner;
    cryptoWeaknessScanner;
    secretScanner;
    configSecurityScanner;
    prototypePollutionScanner;
    policy;
    logger;
    reportGenerator;
    constructor(xssScanner, injectionScanner, cryptoWeaknessScanner, secretScanner, configSecurityScanner, prototypePollutionScanner, policy, logger, reportGenerator) {
        this.xssScanner = xssScanner;
        this.injectionScanner = injectionScanner;
        this.cryptoWeaknessScanner = cryptoWeaknessScanner;
        this.secretScanner = secretScanner;
        this.configSecurityScanner = configSecurityScanner;
        this.prototypePollutionScanner = prototypePollutionScanner;
        this.policy = policy;
        this.logger = logger;
        this.reportGenerator = reportGenerator;
    }
    async scan(input) {
        const startedAt = process.hrtime.bigint();
        const policyConfig = this.policy.getPolicy(input.projectContext.securityPolicyLevel);
        let workingProject = input.project;
        const allViolations = [];
        // Non-mutating scanners (findings only, project passes through unchanged).
        allViolations.push(...this.xssScanner.scan(workingProject).violations);
        allViolations.push(...this.injectionScanner.scan(workingProject).violations);
        allViolations.push(...this.cryptoWeaknessScanner.scan(workingProject).violations);
        // Mutating scanners (may sanitize and return a cleaned project).
        const secretResult = this.secretScanner.scan(workingProject);
        allViolations.push(...secretResult.violations);
        workingProject = secretResult.project;
        const configResult = this.configSecurityScanner.scan(workingProject);
        allViolations.push(...configResult.violations);
        workingProject = configResult.project;
        allViolations.push(...this.prototypePollutionScanner.scan(workingProject).violations);
        const riskScore = calculateRiskScore(allViolations);
        // A non-cleanable violation always forces BLOCKED, regardless of its
        // severity: "cleanable: false" means the scanner could not actually
        // repair the issue (see PrototypePollutionScanner, XSSScanner,
        // InjectionScanner, CryptoWeaknessScanner) — labeling the result
        // CLEANED would ship an unmodified, unresolved vulnerability (e.g. an
        // Object.assign(target, req.body) prototype-pollution sink) straight
        // to Build Security (Layer 4).
        const hasBlockingViolation = allViolations.some((v) => !v.cleanable);
        const overThreshold = riskScore >= policyConfig.blockThreshold;
        let status;
        if (hasBlockingViolation || overThreshold) {
            status = "BLOCKED";
        }
        else if (allViolations.length > 0) {
            status = "CLEANED";
        }
        else {
            status = "PASS";
        }
        const recommendations = buildRecommendations(allViolations);
        const executionTimeMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
        const executionTime = `${executionTimeMs.toFixed(2)}ms`;
        const securityReport = this.reportGenerator.generate(status, riskScore, allViolations, recommendations);
        this.logger.log({
            timestamp: new Date().toISOString(),
            projectId: input.projectContext.projectId,
            riskScore,
            violationCount: allViolations.length,
            decision: status,
            executionTime,
        });
        return {
            status,
            riskScore,
            sanitizedProject: status === "BLOCKED" ? null : workingProject,
            violations: allViolations,
            recommendations,
            executionTime,
            securityReport,
        };
    }
}
exports.CodeSecurityService = CodeSecurityService;
