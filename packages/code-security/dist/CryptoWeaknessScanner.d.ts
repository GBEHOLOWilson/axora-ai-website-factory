/**
 * CryptoWeaknessScanner.ts
 *
 * Flags two common, easy-to-miss mistakes:
 *  - `Math.random()` used where a security-sensitive value (token,
 *    session id, password reset code...) is being generated. It is not
 *    cryptographically secure and is predictable.
 *  - MD5/SHA1 used via `crypto.createHash()`, both broken for security
 *    purposes (collision-prone; unsuitable for passwords or signatures).
 *
 * Neither is auto-cleanable here: swapping the algorithm or generator
 * is a deliberate choice with API implications (e.g. `crypto.randomUUID()`
 * vs `crypto.randomBytes()` have different call sites), so this scanner
 * flags and recommends rather than silently rewriting code.
 */
import type { ICryptoWeaknessScanner } from "./interfaces";
import type { GeneratedProject, StepResult } from "./types";
export declare class CryptoWeaknessScanner implements ICryptoWeaknessScanner {
    scan(project: GeneratedProject): StepResult;
}
