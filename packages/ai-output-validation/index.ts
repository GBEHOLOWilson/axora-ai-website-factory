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

import { AIOutputValidationService } from "./AIOutputValidationService";
import { ContentSecurityScanner } from "./ContentSecurityScanner";
import { DependencyGuard, createAllowlistChecker } from "./DependencyGuard";
import { OutputLogger } from "./OutputLogger";
import { OutputPolicy } from "./OutputPolicy";
import { OutputReport } from "./OutputReport";
import { OutputSizeGuard } from "./OutputSizeGuard";
import { SchemaValidator } from "./SchemaValidator";
import { SecretScanner } from "./SecretScanner";
import { StructureValidator } from "./StructureValidator";
import type { IAIOutputValidationService, PackageExistenceChecker } from "./interfaces";
import type { SecurityPolicyLevel } from "./types";

export function createAIOutputValidationService(
  securityPolicyLevel: SecurityPolicyLevel = "MEDIUM",
  packageExistenceChecker?: PackageExistenceChecker,
): IAIOutputValidationService {
  const policy = new OutputPolicy();
  const policyConfig = policy.getPolicy(securityPolicyLevel);

  return new AIOutputValidationService(
    new SchemaValidator(),
    new ContentSecurityScanner(),
    new SecretScanner(),
    new DependencyGuard(policyConfig, packageExistenceChecker ?? createAllowlistChecker(policyConfig.dependencyAllowlist)),
    new StructureValidator(),
    new OutputSizeGuard(policyConfig),
    policy,
    new OutputLogger(),
    new OutputReport(),
  );
}

// Re-export building blocks for custom wiring / testing.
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
