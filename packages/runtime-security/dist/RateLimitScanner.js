"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimitScanner = void 0;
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
class RateLimitScanner {
    name = "RateLimitScanner";
    static SERVER_ENTRY_PATTERN = /\bfastify\s*\(/i;
    static RATE_LIMIT_PATTERN = /@fastify\/rate-limit|rateLimit\s*\(/i;
    scan(context) {
        const serverFiles = context.files.filter((file) => RateLimitScanner.SERVER_ENTRY_PATTERN.test(file.content));
        if (serverFiles.length === 0) {
            // No Fastify entry point found in this project — nothing for
            // this scanner to evaluate.
            return [];
        }
        const hasRateLimit = context.files.some((file) => RateLimitScanner.RATE_LIMIT_PATTERN.test(file.content));
        if (hasRateLimit) {
            return [];
        }
        return [
            {
                category: "MISSING_RATE_LIMIT",
                severity: "LOW",
                detail: "No rate limiting plugin (e.g. @fastify/rate-limit) is registered on the Fastify server. " +
                    "The API has no built-in defense against brute-force or basic request flooding.",
                location: serverFiles[0].path,
                autoFixed: false,
            },
        ];
    }
    clean(files) {
        // Not auto-fixed by design — see class documentation above.
        return files;
    }
}
exports.RateLimitScanner = RateLimitScanner;
