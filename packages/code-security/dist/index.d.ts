/**
 * index.ts
 *
 * Public entry point of the Code Security module (Security Engine —
 * Layer 3). Wires the default dependency graph and exposes a single
 * `createCodeSecurityService()` factory, plus every building block for
 * custom wiring or testing.
 */
import type { ICodeSecurityService } from "./interfaces";
import type { SecurityPolicyLevel } from "./types";
export declare function createCodeSecurityService(securityPolicyLevel?: SecurityPolicyLevel): ICodeSecurityService;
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
