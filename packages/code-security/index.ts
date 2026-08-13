/**
 * index.ts
 *
 * Public entry point of the Code Security module (Security Engine —
 * Layer 3). Wires the default dependency graph and exposes a single
 * `createCodeSecurityService()` factory, plus every building block for
 * custom wiring or testing.
 */

import { CodeSecurityLogger } from "./CodeSecurityLogger";
import { CodeSecurityPolicy } from "./CodeSecurityPolicy";
import { CodeSecurityReport } from "./CodeSecurityReport";
import { CodeSecurityService } from "./CodeSecurityService";
import { ConfigSecurityScanner } from "./ConfigSecurityScanner";
import { CryptoWeaknessScanner } from "./CryptoWeaknessScanner";
import { InjectionScanner } from "./InjectionScanner";
import { PrototypePollutionScanner } from "./PrototypePollutionScanner";
import { SecretScanner } from "./SecretScanner";
import { XSSScanner } from "./XSSScanner";
import type { ICodeSecurityService } from "./interfaces";
import type { SecurityPolicyLevel } from "./types";

export function createCodeSecurityService(
  securityPolicyLevel: SecurityPolicyLevel = "MEDIUM",
): ICodeSecurityService {
  const policy = new CodeSecurityPolicy();
  const policyConfig = policy.getPolicy(securityPolicyLevel);

  return new CodeSecurityService(
    new XSSScanner(),
    new InjectionScanner(),
    new CryptoWeaknessScanner(),
    new SecretScanner(),
    new ConfigSecurityScanner(policyConfig),
    new PrototypePollutionScanner(),
    policy,
    new CodeSecurityLogger(),
    new CodeSecurityReport(),
  );
}

export { CodeSecurityLogger } from "./CodeSecurityLogger";
export { CodeSecurityPolicy } from "./CodeSecurityPolicy";
export { CodeSecurityReport } from "./CodeSecurityReport";
export { CodeSecurityService } from "./CodeSecurityService";
export { ConfigSecurityScanner } from "./ConfigSecurityScanner";
export { CryptoWeaknessScanner } from "./CryptoWeaknessScanner";
export { InjectionScanner } from "./InjectionScanner";
export { PrototypePollutionScanner } from "./PrototypePollutionScanner";
export { SecretScanner } from "./SecretScanner";
export { XSSScanner } from "./XSSScanner";
export * from "./types";
export * from "./interfaces";
