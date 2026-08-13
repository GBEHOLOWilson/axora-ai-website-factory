import { IRuntimeScanner } from "./interfaces/IRuntimeScanner";
import { RuntimeSecurityPolicy } from "./RuntimeSecurityPolicy";
import { RuntimeRiskScore } from "./RuntimeRiskScore";
import { RuntimeSecurityLogger } from "./RuntimeSecurityLogger";
import { RuntimeSecurityReportBuilder } from "./RuntimeSecurityReport";
import { RuntimeSecurityInput, RuntimeSecurityOutput } from "./types";
/**
 * RuntimeSecurityService.ts
 *
 * Orchestrator for Layer 7. Every scanner is injected — the service
 * itself never instantiates a scanner directly — so the set of checks
 * can be extended or reordered without touching this file, and every
 * dependency is fully mockable in tests.
 *
 * Decision logic, corrected from the bug found in Layer 5 (Image
 * Security) and re-verified for Layer 6 (Deployment Compatibility):
 * the service NEVER blocks purely because the aggregated risk score
 * crosses the policy threshold before cleanup has been attempted. It
 * always runs scan -> clean -> re-scan first. Only a violation that is
 * still present after cleanup and that the policy considers
 * non-fixable can produce BLOCKED.
 */
export declare class RuntimeSecurityService {
    private readonly scanners;
    private readonly policy;
    private readonly riskScore;
    private readonly logger;
    private readonly reportBuilder;
    constructor(scanners: IRuntimeScanner[], policy: RuntimeSecurityPolicy, riskScore: RuntimeRiskScore, logger: RuntimeSecurityLogger, reportBuilder: RuntimeSecurityReportBuilder);
    run(input: RuntimeSecurityInput): RuntimeSecurityOutput;
    private scanAll;
    private cleanAll;
    private finalize;
}
