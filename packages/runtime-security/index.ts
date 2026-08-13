import { RuntimeSecurityService } from "./RuntimeSecurityService";
import { RuntimeSecurityPolicy } from "./RuntimeSecurityPolicy";
import { RuntimeRiskScore } from "./RuntimeRiskScore";
import { RuntimeSecurityLogger } from "./RuntimeSecurityLogger";
import { RuntimeSecurityReportBuilder } from "./RuntimeSecurityReport";
import { RateLimitScanner } from "./RateLimitScanner";
import { SecurityHeadersScanner } from "./SecurityHeadersScanner";
import { ErrorLeakageScanner } from "./ErrorLeakageScanner";
import { PayloadLimitScanner } from "./PayloadLimitScanner";
import { ProcessResilienceScanner } from "./ProcessResilienceScanner";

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
export function createRuntimeSecurityService(): RuntimeSecurityService {
  const policy = new RuntimeSecurityPolicy();

  return new RuntimeSecurityService(
    [
      new RateLimitScanner(),
      new SecurityHeadersScanner(),
      new ErrorLeakageScanner(),
      new PayloadLimitScanner(),
      new ProcessResilienceScanner(),
    ],
    policy,
    new RuntimeRiskScore(policy),
    new RuntimeSecurityLogger(),
    new RuntimeSecurityReportBuilder()
  );
}
