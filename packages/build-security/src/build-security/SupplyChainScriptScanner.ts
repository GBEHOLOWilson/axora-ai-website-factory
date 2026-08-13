import { makeViolation, tryParsePackageJson } from './BuildSecurityUtils';
import { IScanner } from './interfaces';
import { FileEntry, ProjectContext, ScannerResult } from './types';

const LIFECYCLE_HOOKS = ['preinstall', 'install', 'postinstall', 'prepare', 'preprepare', 'postprepare'];

/** Patterns that indicate a lifecycle script is fetching and executing remote code, or hiding intent. */
const SUSPICIOUS_PATTERNS: Array<{ regex: RegExp; label: string }> = [
  { regex: /curl\s+[^\s|]+\s*\|\s*(sh|bash)/i, label: 'pipes a remote download directly into a shell (curl | sh)' },
  { regex: /wget\s+[^\s|]+\s*\|\s*(sh|bash)/i, label: 'pipes a remote download directly into a shell (wget | sh)' },
  { regex: /node\s+-e\s+["']/i, label: 'executes an inline Node.js one-liner from a lifecycle hook' },
  { regex: /require\(['"]child_process['"]\)/i, label: 'invokes child_process directly from a lifecycle hook' },
  { regex: /base64\s+-d/i, label: 'decodes a base64 payload, a common obfuscation technique' },
  { regex: /eval\(/i, label: 'calls eval() from a lifecycle hook' },
  { regex: /\bnc\s+-e\b|\/dev\/tcp\//i, label: 'matches a reverse-shell pattern (nc -e / /dev/tcp)' },
];

/**
 * Detects malicious npm lifecycle scripts — the classic supply-chain attack vector where a
 * dependency (or a transitive sub-dependency listed directly in package.json for this project)
 * runs arbitrary code the instant `npm install` executes, before any application code runs.
 */
export class SupplyChainScriptScanner implements IScanner {
  public readonly name = 'SupplyChainScriptScanner';

  public scan(files: FileEntry[], _context?: ProjectContext): ScannerResult {
    const packageJsonFile = files.find((f) => f.path.toLowerCase().endsWith('package.json'));
    const pkg = tryParsePackageJson(packageJsonFile?.content);
    if (!pkg?.scripts) {
      return { violations: [] };
    }

    const violations = Object.entries(pkg.scripts).flatMap(([scriptName, command]) => {
      if (!LIFECYCLE_HOOKS.includes(scriptName)) return [];

      const matches = SUSPICIOUS_PATTERNS.filter((p) => p.regex.test(command));
      if (matches.length === 0) return [];

      return [
        makeViolation(
          'SUPPLY_CHAIN_SCRIPT',
          'CRITICAL',
          `Lifecycle script "${scriptName}" ${matches.map((m) => m.label).join('; ')}.`,
          `Remove or replace the "${scriptName}" script — lifecycle hooks should never fetch or execute remote code. If this is required, pin an audited, vendored script instead.`,
          { filePath: packageJsonFile?.path, evidence: command, autoFixable: false },
        ),
      ];
    });

    return { violations };
  }
}
