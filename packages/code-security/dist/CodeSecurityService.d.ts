/**
 * CodeSecurityService.ts
 *
 * Orchestrator and single entry point for Layer 3 of the Security
 * Engine. Runs after the Project Builder has assembled real files, and
 * before Build Security (Layer 4) packages anything.
 *
 * Pipeline:
 *   XSS Scan → Injection Scan → Crypto Weakness Scan → Secret Scan (2nd pass)
 *   → Config Security Scan → Prototype Pollution Scan → decide
 *
 * Only 3 outcomes here (no RETRY): there is no LLM to ask for a new
 * generation at this stage — the project already exists as files.
 */
import type { ICodeSecretScanner, ICodeSecurityLogger, ICodeSecurityPolicy, ICodeSecurityReportGenerator, ICodeSecurityService, IConfigSecurityScanner, ICryptoWeaknessScanner, IInjectionScanner, IPrototypePollutionScanner, IXSSScanner } from "./interfaces";
import type { CodeSecurityInput, CodeSecurityResult } from "./types";
export declare class CodeSecurityService implements ICodeSecurityService {
    private readonly xssScanner;
    private readonly injectionScanner;
    private readonly cryptoWeaknessScanner;
    private readonly secretScanner;
    private readonly configSecurityScanner;
    private readonly prototypePollutionScanner;
    private readonly policy;
    private readonly logger;
    private readonly reportGenerator;
    constructor(xssScanner: IXSSScanner, injectionScanner: IInjectionScanner, cryptoWeaknessScanner: ICryptoWeaknessScanner, secretScanner: ICodeSecretScanner, configSecurityScanner: IConfigSecurityScanner, prototypePollutionScanner: IPrototypePollutionScanner, policy: ICodeSecurityPolicy, logger: ICodeSecurityLogger, reportGenerator: ICodeSecurityReportGenerator);
    scan(input: CodeSecurityInput): Promise<CodeSecurityResult>;
}
