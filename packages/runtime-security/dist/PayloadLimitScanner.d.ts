import { IRuntimeScanner, RuntimeScanContext } from "./interfaces/IRuntimeScanner";
import { ProjectFile, RuntimeViolation } from "./types";
/**
 * PayloadLimitScanner.ts
 *
 * Fastify defaults to a 1MB body limit already, but AI-generated
 * server bootstrap code frequently omits any explicit `bodyLimit` —
 * meaning the actual limit in production is whatever the framework's
 * current default happens to be, undocumented and unverified in this
 * project's own code. This scanner requires the limit to be explicit,
 * not implicit, so a future framework upgrade can't silently change
 * the effective limit without anyone noticing.
 *
 * Auto-fixable: inserting an explicit, conservative default is a
 * strictly additive change to the Fastify constructor options object.
 */
export declare class PayloadLimitScanner implements IRuntimeScanner {
    readonly name = "PayloadLimitScanner";
    private static readonly DEFAULT_BODY_LIMIT_BYTES;
    private static readonly INSTANTIATION_PATTERN;
    private static readonly BODY_LIMIT_PATTERN;
    scan(context: RuntimeScanContext): RuntimeViolation[];
    clean(files: ProjectFile[]): ProjectFile[];
    private injectBodyLimit;
}
