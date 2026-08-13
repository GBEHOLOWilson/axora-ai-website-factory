import { IRuntimeScanner, RuntimeScanContext } from "./interfaces/IRuntimeScanner";
import { ProjectFile, RuntimeViolation } from "./types";
/**
 * SecurityHeadersScanner.ts
 *
 * Distinct from the CORS/cookie checks performed by Code Security
 * (Layer 3): this scanner verifies that security-relevant HTTP
 * response headers are actually attached to every outgoing response at
 * runtime, either via @fastify/helmet or a manual onSend hook.
 * A header that only exists in a comment or in dead code never reaches
 * the browser — this scanner looks for a hook that runs on every
 * response, not just the string "helmet" somewhere in the repo.
 *
 * Missing headers are auto-fixable: injecting a fixed, well-known set
 * of headers on every response is a safe, mechanical, additive change
 * that cannot break existing application behavior.
 */
export declare class SecurityHeadersScanner implements IRuntimeScanner {
    readonly name = "SecurityHeadersScanner";
    private static readonly INSTANTIATION_PATTERN;
    private static readonly HELMET_PATTERN;
    private static readonly ONSEND_SECURITY_HEADER_PATTERN;
    scan(context: RuntimeScanContext): RuntimeViolation[];
    clean(files: ProjectFile[]): ProjectFile[];
    private findServerEntry;
    private hasSecurityHeaders;
    private injectHeadersHook;
}
