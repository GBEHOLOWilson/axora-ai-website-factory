/**
 * OutputPolicy.ts
 *
 * Resolves strictness thresholds from a project's declared security
 * policy level. A "school landing page" (LOW) and a "banking micro-site"
 * (HIGH) must not be judged by the same yardstick — this is the single
 * place that encodes that difference, so no validator hardcodes its own
 * thresholds.
 */
import type { IOutputPolicy } from "./interfaces";
import type { PolicyConfig, SecurityPolicyLevel } from "./types";
export declare class OutputPolicy implements IOutputPolicy {
    getPolicy(level: SecurityPolicyLevel): PolicyConfig;
}
