/**
 * Minimal ambient declarations for the two Node built-ins used by the test suite.
 * @types/node cannot be installed in this sandbox (no network access), and pulling in
 * the full Node type surface just to type two modules would be overkill anyway — this
 * mirrors the "zero external dependency" choice already made for Layers 1-7.
 */
declare module "node:test" {
  export type TestFn = () => void | Promise<void>;
  export function test(name: string, fn: TestFn): void;
  export function describe(name: string, fn: () => void): void;
}

declare module "node:assert/strict" {
  interface StrictAssert {
    (value: unknown, message?: string): void;
    equal(actual: unknown, expected: unknown, message?: string): void;
    notEqual(actual: unknown, expected: unknown, message?: string): void;
    deepEqual(actual: unknown, expected: unknown, message?: string): void;
    ok(value: unknown, message?: string): void;
    match(value: string, regexp: RegExp, message?: string): void;
    throws(fn: () => void, message?: string): void;
  }
  const assert: StrictAssert;
  export default assert;
}
