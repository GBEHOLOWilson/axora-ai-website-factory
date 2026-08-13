/**
 * Minimal ambient declarations for `node:assert` and `node:test`.
 *
 * This sandbox has no network access to install `@types/node`. In the real project's CI
 * (GitLab CI/CD, per the TECH ONE spec) `@types/node` would simply be a devDependency and this
 * file would not exist. It exists only so `tsc --strict` can type-check the test suite offline;
 * it declares nothing that changes runtime behavior — Node's real built-in modules are used.
 */
declare module 'node:assert' {
  interface Assert {
    (value: unknown, message?: string): asserts value;
    strictEqual(actual: unknown, expected: unknown, message?: string): void;
    deepStrictEqual(actual: unknown, expected: unknown, message?: string): void;
    ok(value: unknown, message?: string): asserts value;
    match(value: string, regExp: RegExp, message?: string): void;
  }
  const assert: Assert;
  export default assert;
}

declare module 'node:test' {
  export type TestFn = () => void | Promise<void>;
  export function test(name: string, fn: TestFn): void;
}
