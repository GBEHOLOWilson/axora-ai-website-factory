import { IBuildSecurityPolicy } from './interfaces';
import { SecurityPolicyLevel, SecurityStatus, Violation } from './types';
/**
 * Decides PASS / CLEANED / BLOCKED from a violation list and a policy level.
 *
 * CLEANED never actually happens in this layer today (no scanner here currently auto-fixes —
 * unlike Layer 3's ConfigSecurityScanner, there is no safe automatic rewrite for a CVE'd
 * dependency, a malicious lifecycle script, an exposed client secret, a dangerous build script,
 * or a stale lockfile without running real package-manager commands). The policy still exposes
 * CLEANED as a first-class outcome so a future auto-fixing scanner (e.g. one that bumps a pinned
 * dependency version) can be added without changing this contract.
 */
export declare class BuildSecurityPolicy implements IBuildSecurityPolicy {
    getBlockingSeverities(level: SecurityPolicyLevel): ReadonlySet<Violation['severity']>;
    computeStatus(violations: Violation[], level: SecurityPolicyLevel): SecurityStatus;
}
