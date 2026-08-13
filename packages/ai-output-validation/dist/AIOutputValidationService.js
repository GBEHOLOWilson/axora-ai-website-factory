"use strict";
/**
 * AIOutputValidationService.ts
 *
 * Orchestrator and single entry point for Layer 2 of the Security
 * Engine. No LLM output becomes a real project file without passing
 * through this service first.
 *
 * Pipeline (matches the module's documented flow):
 *
 *   Schema Validation
 *     → invalid: RETRY (bounded) → exhausted: BLOCKED
 *     → valid, continue
 *   Content Security Scan   (XSS / eval / iframe / inline JS / prompt leak)
 *   Secret Scanner
 *   Dependency Guard        (slopsquatting protection)
 *   Structure Validator     (broken local file references)
 *   Output Size Guard
 *   → decide PASS / CLEANED / BLOCKED
 *
 * Every step returns violations in the same shape (Common Security
 * Contract), so this orchestrator has no special-cased knowledge of any
 * single validator's internals — it only aggregates and decides.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AIOutputValidationService = void 0;
const SEVERITY_BASE_SCORE = {
    LOW: 15,
    MEDIUM: 40,
    HIGH: 65,
    CRITICAL: 90,
};
/**
 * Same scoring philosophy as Layer 1 (Prompt Security): the single most
 * severe violation dominates the score, every additional violation only
 * contributes a fraction of its own weight — so ten low-severity notices
 * cannot dilute one critical finding, but they still nudge the score up.
 */
function calculateRiskScore(violations) {
    if (violations.length === 0)
        return 0;
    const scores = violations.map((v) => SEVERITY_BASE_SCORE[v.severity]).sort((a, b) => b - a);
    const [highest, ...rest] = scores;
    const secondaryContribution = rest.reduce((sum, s) => sum + s * 0.15, 0);
    return Math.min(100, Math.round((highest ?? 0) + secondaryContribution));
}
function buildRecommendations(violations) {
    const recommendations = new Set();
    for (const v of violations) {
        switch (v.category) {
            case "SCHEMA_INVALID":
                recommendations.add("Regenerate the output so it conforms to the expected JSON schema.");
                break;
            case "INLINE_SCRIPT":
            case "INLINE_EVENT_HANDLER":
                recommendations.add("Instruct the model to use event listeners/React handlers instead of inline HTML attributes or <script> tags.");
                break;
            case "EVAL_USAGE":
                recommendations.add("Rewrite the flagged logic without eval()/Function() — this cannot be auto-repaired and must be regenerated or hand-fixed.");
                break;
            case "DANGEROUS_IFRAME":
                recommendations.add("Confirm the iframe source is trusted; a restrictive sandbox attribute was applied automatically.");
                break;
            case "HARDCODED_SECRET":
                recommendations.add("Move redacted secrets to environment variables managed outside generated code.");
                break;
            case "SYSTEM_PROMPT_LEAK":
                recommendations.add("Review prompt engineering to prevent system/developer instructions from leaking into user-facing output.");
                break;
            case "HALLUCINATED_DEPENDENCY":
                recommendations.add("Manually verify unlisted dependencies (or plug in a live registry lookup) before installing them.");
                break;
            case "BROKEN_FILE_REFERENCE":
                recommendations.add("Regenerate the missing referenced file(s) or remove the dangling import.");
                break;
            case "OVERSIZED_OUTPUT":
                recommendations.add("Reduce generation scope (e.g. split into multiple smaller generation steps).");
                break;
        }
    }
    return Array.from(recommendations);
}
class AIOutputValidationService {
    schemaValidator;
    contentSecurityScanner;
    secretScanner;
    dependencyGuard;
    structureValidator;
    sizeGuard;
    policy;
    logger;
    reportGenerator;
    constructor(schemaValidator, contentSecurityScanner, secretScanner, dependencyGuard, structureValidator, sizeGuard, policy, logger, reportGenerator) {
        this.schemaValidator = schemaValidator;
        this.contentSecurityScanner = contentSecurityScanner;
        this.secretScanner = secretScanner;
        this.dependencyGuard = dependencyGuard;
        this.structureValidator = structureValidator;
        this.sizeGuard = sizeGuard;
        this.policy = policy;
        this.logger = logger;
        this.reportGenerator = reportGenerator;
    }
    async validate(input) {
        const startedAt = process.hrtime.bigint();
        const policyConfig = this.policy.getPolicy(input.projectContext.securityPolicyLevel);
        // --- Step 1: Schema validation ------------------------------------
        const schemaResult = this.schemaValidator.validate(input.rawOutput, input.expectedSchema);
        if (!schemaResult.valid) {
            const canRetry = input.retryCount < input.maxRetries;
            const violation = {
                category: "SCHEMA_INVALID",
                severity: "MEDIUM",
                detail: schemaResult.errors.join(" "),
                cleanable: false,
            };
            return this.finalize({
                status: canRetry ? "RETRY" : "BLOCKED",
                violations: [violation],
                sanitizedOutput: null,
                projectId: input.projectContext.projectId,
                retryCount: input.retryCount,
                startedAt,
            });
        }
        let workingOutput = schemaResult.value;
        const allViolations = [];
        // --- Step 2: Content security scan --------------------------------
        const contentResult = this.contentSecurityScanner.scan(workingOutput);
        allViolations.push(...contentResult.violations);
        workingOutput = contentResult.output;
        // --- Step 3: Secret scanner -----------------------------------------
        const secretResult = this.secretScanner.scan(workingOutput);
        allViolations.push(...secretResult.violations);
        workingOutput = secretResult.output;
        // --- Step 4: Dependency guard ----------------------------------------
        const dependencyResult = await this.dependencyGuard.check(workingOutput);
        allViolations.push(...dependencyResult.violations);
        // --- Step 5: Structure validator -------------------------------------
        const structureResult = this.structureValidator.validate(workingOutput);
        allViolations.push(...structureResult.violations);
        const structureBroken = structureResult.violations.length > 0;
        if (structureBroken && input.retryCount < input.maxRetries) {
            // Broken local references are treated like schema incoherence:
            // worth one bounded regeneration attempt before giving up.
            return this.finalize({
                status: "RETRY",
                violations: allViolations,
                sanitizedOutput: workingOutput,
                projectId: input.projectContext.projectId,
                retryCount: input.retryCount,
                startedAt,
            });
        }
        // --- Step 6: Size guard ------------------------------------------------
        const sizeResult = this.sizeGuard.check(workingOutput);
        allViolations.push(...sizeResult.violations);
        // --- Decision ------------------------------------------------------
        const riskScore = calculateRiskScore(allViolations);
        // A non-cleanable violation always forces BLOCKED, regardless of its
        // severity: "cleanable: false" means the pipeline could not actually
        // repair the issue (see DependencyGuard / StructureValidator), so
        // labeling the result CLEANED would ship an unmodified, unresolved
        // problem (e.g. an unverified/slopsquatted dependency, or a broken
        // local import) straight to the Project Builder.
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
        return this.finalize({
            status,
            violations: allViolations,
            sanitizedOutput: status === "BLOCKED" ? null : workingOutput,
            projectId: input.projectContext.projectId,
            retryCount: input.retryCount,
            startedAt,
        });
    }
    finalize(args) {
        const riskScore = calculateRiskScore(args.violations);
        const recommendations = buildRecommendations(args.violations);
        const executionTimeMs = Number(process.hrtime.bigint() - args.startedAt) / 1_000_000;
        const executionTime = `${executionTimeMs.toFixed(2)}ms`;
        const securityReport = this.reportGenerator.generate(args.status, riskScore, args.violations, recommendations);
        this.logger.log({
            timestamp: new Date().toISOString(),
            projectId: args.projectId,
            retryCount: args.retryCount,
            riskScore,
            violationCount: args.violations.length,
            decision: args.status,
            executionTime,
        });
        return {
            status: args.status,
            riskScore,
            sanitizedOutput: args.sanitizedOutput,
            violations: args.violations,
            recommendations,
            executionTime,
            securityReport,
        };
    }
}
exports.AIOutputValidationService = AIOutputValidationService;
