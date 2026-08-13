import assert from 'node:assert';
import { test } from 'node:test';
import { ClientSecretExposureScanner } from '../ClientSecretExposureScanner';
import { ProjectContext } from '../types';

const context: ProjectContext = { projectId: 'p1', userId: 'u1', projectType: 'showcase-website' };

test('flags a NEXT_PUBLIC_ variable whose name suggests a secret', () => {
  const scanner = new ClientSecretExposureScanner();
  const result = scanner.scan(
    [{ path: '.env.production', content: 'NEXT_PUBLIC_API_KEY=sk-abcdef123456\nNEXT_PUBLIC_SITE_NAME=MyShowcase' }],
    context,
  );
  assert.strictEqual(result.violations.length, 1);
  assert.strictEqual(result.violations[0].scanner, 'CLIENT_SECRET_EXPOSURE');
  assert.match(result.violations[0].evidence ?? '', /NEXT_PUBLIC_API_KEY/);
});

test('does not flag a public, non-secret NEXT_PUBLIC_ variable', () => {
  const scanner = new ClientSecretExposureScanner();
  const result = scanner.scan([{ path: '.env', content: 'NEXT_PUBLIC_SITE_TITLE=My Bakery' }], context);
  assert.strictEqual(result.violations.length, 0);
});

test('does not flag a correctly server-only secret variable', () => {
  const scanner = new ClientSecretExposureScanner();
  const result = scanner.scan([{ path: '.env', content: 'DATABASE_URL=postgres://user:pass@host/db' }], context);
  assert.strictEqual(result.violations.length, 0);
});

test('flags a REACT_APP_ secret referenced directly in source code', () => {
  const scanner = new ClientSecretExposureScanner();
  const result = scanner.scan(
    [{ path: 'src/api/client.ts', content: 'const key = process.env.REACT_APP_SECRET_TOKEN;' }],
    context,
  );
  assert.strictEqual(result.violations.length, 1);
});

test('flags a VITE_ secret read via import.meta.env', () => {
  const scanner = new ClientSecretExposureScanner();
  const result = scanner.scan(
    [{ path: 'src/main.ts', content: 'const key = import.meta.env.VITE_PRIVATE_KEY;' }],
    context,
  );
  assert.strictEqual(result.violations.length, 1);
});

test('ignores variables without a public prefix', () => {
  const scanner = new ClientSecretExposureScanner();
  const result = scanner.scan([{ path: '.env', content: 'API_KEY=abc123' }], context);
  assert.strictEqual(result.violations.length, 0);
});
