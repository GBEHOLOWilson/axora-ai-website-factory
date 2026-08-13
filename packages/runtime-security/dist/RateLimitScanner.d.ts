import { IRuntimeScanner, RuntimeScanContext } from "./interfaces/IRuntimeScanner";
import { ProjectFile, RuntimeViolation } from "./types";
/**
 * RateLimitScanner.ts
 *
 * Checks whether the Fastify server registers a request rate limiter
 * (e.g. @fastify/rate-limit). Without one, the app has no built-in
 * defense against brute-force or basic application-layer DoS.
 *
 * Deliberately scored LOW and never auto-fixed: injecting a working
 * rate limiter means adding a real dependency and tuning real
 * thresholds (requests/window) for the target traffic — a decision
 * this module surfaces as a recommendation rather than making
 * unilaterally. A hackathon demo missing rate limiting is not a
 * deployment blocker; a bank's login endpoint missing it would be, and
 * that distinction belongs to project sensitivity, applied downstream
 * by RuntimeSecurityPolicy.
 */
export declare class RateLimitScanner implements IRuntimeScanner {
    readonly name = "RateLimitScanner";
    private static readonly SERVER_ENTRY_PATTERN;
    private static readonly RATE_LIMIT_PATTERN;
    scan(context: RuntimeScanContext): RuntimeViolation[];
    clean(files: ProjectFile[]): ProjectFile[];
}
