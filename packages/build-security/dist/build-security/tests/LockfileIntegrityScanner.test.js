"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_assert_1 = __importDefault(require("node:assert"));
const node_test_1 = require("node:test");
const LockfileIntegrityScanner_1 = require("../LockfileIntegrityScanner");
const context = { projectId: 'p1', userId: 'u1', projectType: 'showcase-website' };
function pkgFile(deps) {
    return { path: 'package.json', content: JSON.stringify({ name: 'demo', dependencies: deps }) };
}
(0, node_test_1.test)('flags a missing lockfile', () => {
    const scanner = new LockfileIntegrityScanner_1.LockfileIntegrityScanner();
    const result = scanner.scan([pkgFile({ react: '^18.0.0' })], context, []);
    node_assert_1.default.strictEqual(result.violations.length, 1);
    node_assert_1.default.strictEqual(result.violations[0].severity, 'HIGH');
});
(0, node_test_1.test)('flags multiple conflicting lockfiles', () => {
    const scanner = new LockfileIntegrityScanner_1.LockfileIntegrityScanner();
    const result = scanner.scan([pkgFile({ react: '^18.0.0' })], context, [
        { name: 'package-lock.json', content: '{"packages":{"node_modules/react":{"version":"18.2.0"}}}' },
        { name: 'yarn.lock', content: 'react@^18.0.0:\n  version "18.2.0"' },
    ]);
    node_assert_1.default.strictEqual(result.violations.length, 1);
    node_assert_1.default.strictEqual(result.violations[0].severity, 'MEDIUM');
});
(0, node_test_1.test)('flags a lockfile missing an entry declared in package.json', () => {
    const scanner = new LockfileIntegrityScanner_1.LockfileIntegrityScanner();
    const result = scanner.scan([pkgFile({ react: '^18.0.0', axios: '^1.6.0' })], context, [{ name: 'package-lock.json', content: '{"packages":{"node_modules/react":{"version":"18.2.0"}}}' }]);
    node_assert_1.default.strictEqual(result.violations.length, 1);
    node_assert_1.default.match(result.violations[0].message, /axios/);
});
(0, node_test_1.test)('passes when the single lockfile covers every dependency', () => {
    const scanner = new LockfileIntegrityScanner_1.LockfileIntegrityScanner();
    const result = scanner.scan([pkgFile({ react: '^18.0.0' })], context, [{ name: 'package-lock.json', content: '{"packages":{"node_modules/react":{"version":"18.2.0"}}}' }]);
    node_assert_1.default.strictEqual(result.violations.length, 0);
});
