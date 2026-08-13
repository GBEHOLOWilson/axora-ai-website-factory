import { ProjectFile, ProjectContext, RuntimeViolation } from "../types";
/**
 * Common contract every scanner in this module implements. Each
 * scanner only emits findings from its own category — the orchestrator
 * (RuntimeSecurityService) is the only component that combines results
 * and decides whether cleanup is attempted.
 */
export interface IRuntimeScanner {
    readonly name: string;
    scan(context: RuntimeScanContext): RuntimeViolation[];
    /**
     * Returns a corrected copy of the files, applying every auto-fixable
     * finding this scanner is responsible for. Scanners whose findings
     * are never auto-fixable (none in this module, but the hook exists
     * for consistency with Layers 3-6) may return the input unchanged.
     */
    clean(files: ProjectFile[]): ProjectFile[];
}
export interface RuntimeScanContext {
    files: ProjectFile[];
    projectContext: ProjectContext;
}
