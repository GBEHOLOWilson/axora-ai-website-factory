/**
 * index.ts
 *
 * Public entry point of the AI Output Validation module (Security
 * Engine — Layer 2). Wires up the default dependency graph and exposes
 * a single `createAIOutputValidationService()` factory, plus every
 * type/class a caller might need to assemble a custom graph (e.g. to
 * inject a real npm registry lookup in production instead of the
 * offline allowlist).
 */
import type { IAIOutputValidationService, PackageExistenceChecker } from "./interfaces";
import type { SecurityPolicyLevel } from "./types";
export declare function createAIOutputValidationService(securityPolicyLevel?: SecurityPolicyLevel, packageExistenceChecker?: PackageExistenceChecker): IAIOutputValidationService;
export { AIOutputValidationService } from "./AIOutputValidationService";
export { ContentSecurityScanner } from "./ContentSecurityScanner";
export { DependencyGuard, createAllowlistChecker } from "./DependencyGuard";
export { OutputLogger } from "./OutputLogger";
export { OutputPolicy } from "./OutputPolicy";
export { OutputReport } from "./OutputReport";
export { OutputSizeGuard } from "./OutputSizeGuard";
export { SchemaValidator, DEFAULT_PROJECT_SCHEMA } from "./SchemaValidator";
export { SecretScanner } from "./SecretScanner";
export { StructureValidator } from "./StructureValidator";
export * from "./types";
export * from "./interfaces";
