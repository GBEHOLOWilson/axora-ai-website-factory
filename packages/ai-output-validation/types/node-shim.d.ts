/**
 * node-shim.d.ts
 *
 * SANDBOX-ONLY WORKAROUND. This build environment has no network access,
 * so `@types/node` cannot be installed to type-check `process`,
 * `console`, and `Buffer`. In a real project, delete this file and run:
 *
 *   npm install --save-dev @types/node
 *
 * and remove this file from `include` implicitly (it will simply stop
 * being needed once the real, complete Node types are present).
 */

declare const console: { log(...args: unknown[]): void };

declare const process: {
  hrtime: { bigint(): bigint };
};

declare class Buffer {
  static byteLength(input: string, encoding?: string): number;
}
