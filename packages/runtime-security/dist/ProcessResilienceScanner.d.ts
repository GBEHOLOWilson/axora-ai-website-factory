import { IRuntimeScanner, RuntimeScanContext } from "./interfaces/IRuntimeScanner";
import { ProjectFile, RuntimeViolation } from "./types";
/**
 * ProcessResilienceScanner.ts
 *
 * Without a global `uncaughtException` / `unhandledRejection` handler,
 * a single unexpected error anywhere in the request lifecycle can take
 * the entire Node.js process down, turning a local bug into a
 * full-site outage. This scanner checks for both handlers being
 * registered anywhere in the project and, if either is missing,
 * appends a minimal, safe pair of handlers to the server entry file:
 * log the error and exit cleanly rather than let the process die in an
 * undefined state (the recommended Node.js posture for
 * uncaughtException specifically).
 */
export declare class ProcessResilienceScanner implements IRuntimeScanner {
    readonly name = "ProcessResilienceScanner";
    private static readonly ENTRY_PATTERN;
    private static readonly UNCAUGHT_EXCEPTION_PATTERN;
    private static readonly UNHANDLED_REJECTION_PATTERN;
    scan(context: RuntimeScanContext): RuntimeViolation[];
    clean(files: ProjectFile[]): ProjectFile[];
    private findMissingHandlers;
    private appendHandlers;
}
