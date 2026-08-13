/**
 * node-shim.d.ts
 *
 * SANDBOX-ONLY WORKAROUND — no network access to install `@types/node`
 * here. In a real project, delete this file and run:
 *   npm install --save-dev @types/node
 */

declare const console: { log(...args: unknown[]): void };

declare const process: {
  hrtime: { bigint(): bigint };
};
