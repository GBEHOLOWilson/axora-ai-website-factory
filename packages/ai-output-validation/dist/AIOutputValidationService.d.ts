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
import type { IAIOutputValidationService, IContentSecurityScanner, IDependencyGuard, IOutputLogger, IOutputPolicy, IOutputReportGenerator, IOutputSizeGuard, ISchemaValidator, ISecretScanner, IStructureValidator } from "./interfaces";
import type { ValidationInput, ValidationResult } from "./types";
export declare class AIOutputValidationService implements IAIOutputValidationService {
    private readonly schemaValidator;
    private readonly contentSecurityScanner;
    private readonly secretScanner;
    private readonly dependencyGuard;
    private readonly structureValidator;
    private readonly sizeGuard;
    private readonly policy;
    private readonly logger;
    private readonly reportGenerator;
    constructor(schemaValidator: ISchemaValidator, contentSecurityScanner: IContentSecurityScanner, secretScanner: ISecretScanner, dependencyGuard: IDependencyGuard, structureValidator: IStructureValidator, sizeGuard: IOutputSizeGuard, policy: IOutputPolicy, logger: IOutputLogger, reportGenerator: IOutputReportGenerator);
    validate(input: ValidationInput): Promise<ValidationResult>;
    private finalize;
}
