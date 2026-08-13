import assert from 'node:assert';
import { test } from 'node:test';
import { LockfileIntegrityScanner } from '../LockfileIntegrityScanner';
import { ProjectContext } from '../types';

const context: ProjectContext = { projectId: 'p1', userId: 'u1', projectType: 'showcase-website' };

function pkgFile(deps: Record<string, string>) {
  return { path: 'package.json', content: JSON.stringify({ name: 'demo', dependencies: deps }) };
}

test('flags a missing lockfile', () => {
  const scanner = new LockfileIntegrityScanner();
  const result = scanner.scan([pkgFile({ react: '^18.0.0' })], context, []);
  assert.strictEqual(result.violations.length, 1);
  assert.strictEqual(result.violations[0].severity, 'HIGH');
});

test('flags multiple conflicting lockfiles', () => {
  const scanner = new LockfileIntegrityScanner();
  const result = scanner.scan(
    [pkgFile({ react: '^18.0.0' })],
    context,
    [
      { name: 'package-lock.json', content: '{"packages":{"node_modules/react":{"version":"18.2.0"}}}' },
      { name: 'yarn.lock', content: 'react@^18.0.0:\n  version "18.2.0"' },
    ],
  );
  assert.strictEqual(result.violations.length, 1);
  assert.strictEqual(result.violations[0].severity, 'MEDIUM');
});

test('flags a lockfile missing an entry declared in package.json', () => {
  const scanner = new LockfileIntegrityScanner();
  const result = scanner.scan(
    [pkgFile({ react: '^18.0.0', axios: '^1.6.0' })],
    context,
    [{ name: 'package-lock.json', content: '{"packages":{"node_modules/react":{"version":"18.2.0"}}}' }],
  );
  assert.strictEqual(result.violations.length, 1);
  assert.match(result.violations[0].message, /axios/);
});

test('passes when the single lockfile covers every dependency', () => {
  const scanner = new LockfileIntegrityScanner();
  const result = scanner.scan(
    [pkgFile({ react: '^18.0.0' })],
    context,
    [{ name: 'package-lock.json', content: '{"packages":{"node_modules/react":{"version":"18.2.0"}}}' }],
  );
  assert.strictEqual(result.violations.length, 0);
});
