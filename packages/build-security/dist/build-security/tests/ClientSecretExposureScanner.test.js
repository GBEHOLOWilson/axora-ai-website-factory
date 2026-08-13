"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_assert_1 = __importDefault(require("node:assert"));
const node_test_1 = require("node:test");
const ClientSecretExposureScanner_1 = require("../ClientSecretExposureScanner");
const context = { projectId: 'p1', userId: 'u1', projectType: 'showcase-website' };
(0, node_test_1.test)('flags a NEXT_PUBLIC_ variable whose name suggests a secret', () => {
    const scanner = new ClientSecretExposureScanner_1.ClientSecretExposureScanner();
    const result = scanner.scan([{ path: '.env.production', content: 'NEXT_PUBLIC_API_KEY=sk-abcdef123456\nNEXT_PUBLIC_SITE_NAME=MyShowcase' }], context);
    node_assert_1.default.strictEqual(result.violations.length, 1);
    node_assert_1.default.strictEqual(result.violations[0].scanner, 'CLIENT_SECRET_EXPOSURE');
    node_assert_1.default.match(result.violations[0].evidence ?? '', /NEXT_PUBLIC_API_KEY/);
});
(0, node_test_1.test)('does not flag a public, non-secret NEXT_PUBLIC_ variable', () => {
    const scanner = new ClientSecretExposureScanner_1.ClientSecretExposureScanner();
    const result = scanner.scan([{ path: '.env', content: 'NEXT_PUBLIC_SITE_TITLE=My Bakery' }], context);
    node_assert_1.default.strictEqual(result.violations.length, 0);
});
(0, node_test_1.test)('does not flag a correctly server-only secret variable', () => {
    const scanner = new ClientSecretExposureScanner_1.ClientSecretExposureScanner();
    const result = scanner.scan([{ path: '.env', content: 'DATABASE_URL=postgres://user:pass@host/db' }], context);
    node_assert_1.default.strictEqual(result.violations.length, 0);
});
(0, node_test_1.test)('flags a REACT_APP_ secret referenced directly in source code', () => {
    const scanner = new ClientSecretExposureScanner_1.ClientSecretExposureScanner();
    const result = scanner.scan([{ path: 'src/api/client.ts', content: 'const key = process.env.REACT_APP_SECRET_TOKEN;' }], context);
    node_assert_1.default.strictEqual(result.violations.length, 1);
});
(0, node_test_1.test)('flags a VITE_ secret read via import.meta.env', () => {
    const scanner = new ClientSecretExposureScanner_1.ClientSecretExposureScanner();
    const result = scanner.scan([{ path: 'src/main.ts', content: 'const key = import.meta.env.VITE_PRIVATE_KEY;' }], context);
    node_assert_1.default.strictEqual(result.violations.length, 1);
});
(0, node_test_1.test)('ignores variables without a public prefix', () => {
    const scanner = new ClientSecretExposureScanner_1.ClientSecretExposureScanner();
    const result = scanner.scan([{ path: '.env', content: 'API_KEY=abc123' }], context);
    node_assert_1.default.strictEqual(result.violations.length, 0);
});
