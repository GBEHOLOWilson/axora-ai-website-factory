/**
 * interfaces/index.ts
 *
 * Every service depends on interfaces, never on concrete classes
 * (Dependency Inversion). This makes each piece 100% mockable in tests
 * and lets the orchestrator (AIOutputValidationService) be assembled
 * either manually or via a DI container.
 */
import type { GeneratedProjectOutput, OutputLogEntry, OutputSchema, PolicyConfig, ProjectContext, SecurityPolicyLevel, SecurityReport, StepResult, ValidationInput, ValidationResult, Violation } from "../types";
export interface ISchemaValidator {
    /**
     * Validates `rawOutput` against `schema` (or the module's default
     * project schema when omitted). Returns the parsed value on success —
     * the caller must not assume `rawOutput` was already the right shape.
     */
    validate(rawOutput: unknown, schema?: OutputSchema): {
        valid: true;
        value: GeneratedProjectOutput;
    } | {
        valid: false;
        errors: string[];
    };
}
export interface IContentSecurityScanner {
    scan(output: GeneratedProjectOutput): StepResult;
}
export interface ISecretScanner {
    scan(output: GeneratedProjectOutput): StepResult;
}
/**
 * Abstraction over "does this package really exist". The default
 * implementation only checks a static allowlist (no network access
 * required — safe for a hackathon sandbox). A production deployment can
 * inject a real registry lookup (e.g. `npm view <pkg>`) without touching
 * any calling code.
 */
export type PackageExistenceChecker = (packageName: string) => Promise<boolean> | boolean;
export interface IDependencyGuard {
    check(output: GeneratedProjectOutput): Promise<StepResult> | StepResult;
}
export interface IStructureValidator {
    validate(output: GeneratedProjectOutput): StepResult;
}
export interface IOutputSizeGuard {
    check(output: GeneratedProjectOutput): StepResult;
}
export interface IOutputPolicy {
    getPolicy(level: SecurityPolicyLevel): PolicyConfig;
}
export interface IOutputLogger {
    log(entry: OutputLogEntry): void;
}
export interface IOutputReportGenerator {
    generate(decision: ValidationResult["status"], riskScore: number, violations: Violation[], recommendations: string[]): SecurityReport;
}
export interface IAIOutputValidationService {
    validate(input: ValidationInput): Promise<ValidationResult>;
}
/** Re-exported for convenience so callers can `import { ProjectContext } from "./interfaces"`. */
export type { ProjectContext };
