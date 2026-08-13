import { IRuntimeScanner, RuntimeScanContext } from "./interfaces/IRuntimeScanner";
import { ProjectFile, RuntimeViolation } from "./types";
/**
 * ErrorLeakageScanner.ts
 *
 * Looks for error handlers that forward implementation details (stack
 * traces, raw Error objects, internal messages) straight to the HTTP
 * client. This is a runtime concern, not a source-review concern:
 * Code Security (Layer 3) audits code shape (dangerouslySetInnerHTML,
 * injection patterns); this scanner specifically audits the boundary
 * between "what the server knows" and "what a random visitor is
 * allowed to see" once an error actually occurs in production.
 *
 * Every match here is auto-fixable: replacing an internals-leaking
 * response with a generic message is always safe from a functional
 * standpoint (the endpoint still returns an error), and the original
 * detail is expected to already be captured by server-side logging,
 * not lost.
 */
export declare class ErrorLeakageScanner implements IRuntimeScanner {
    readonly name = "ErrorLeakageScanner";
    private static readonly RULES;
    scan(context: RuntimeScanContext): RuntimeViolation[];
    clean(files: ProjectFile[]): ProjectFile[];
}
