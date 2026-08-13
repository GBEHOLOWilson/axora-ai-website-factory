import { RuntimeSecurityService } from "./RuntimeSecurityService";
export * from "./types";
export * from "./interfaces/IRuntimeScanner";
export { RuntimeSecurityService } from "./RuntimeSecurityService";
export { RuntimeSecurityPolicy } from "./RuntimeSecurityPolicy";
export { RuntimeRiskScore } from "./RuntimeRiskScore";
export { RuntimeSecurityLogger } from "./RuntimeSecurityLogger";
export { RuntimeSecurityReportBuilder } from "./RuntimeSecurityReport";
export { RateLimitScanner } from "./RateLimitScanner";
export { SecurityHeadersScanner } from "./SecurityHeadersScanner";
export { ErrorLeakageScanner } from "./ErrorLeakageScanner";
export { PayloadLimitScanner } from "./PayloadLimitScanner";
export { ProcessResilienceScanner } from "./ProcessResilienceScanner";
/**
 * Default factory wiring every scanner and dependency together with
 * their production configuration. Tests bypass this factory and
 * construct RuntimeSecurityService directly with mocked/partial
 * dependencies instead.
 */
export declare function createRuntimeSecurityService(): RuntimeSecurityService;
