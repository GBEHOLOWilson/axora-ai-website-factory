/**
 * ConfigSecurityScanner.ts
 *
 * Two configuration-level checks that live in server code rather than
 * markup, so they belong here rather than in ContentSecurityScanner
 * (Layer 2), which only ever sees fragments, not a full server file:
 *
 *  - CORS wildcard (`Access-Control-Allow-Origin: *` / `cors({ origin: '*' })`)
 *  - Cookies missing `HttpOnly` / `Secure` / `SameSite`
 *
 * Both are auto-cleanable with a safe, conservative default — unlike
 * XSS/injection findings, fixing these does not change application
 * logic, only tightens a configuration value.
 */
import type { IConfigSecurityScanner } from "./interfaces";
import type { CodePolicyConfig, GeneratedProject, StepResult } from "./types";
export declare class ConfigSecurityScanner implements IConfigSecurityScanner {
    private readonly policy;
    constructor(policy: CodePolicyConfig);
    scan(project: GeneratedProject): StepResult;
}
