import { makeViolation, tryParsePackageJson } from './BuildSecurityUtils';
import { IScanner } from './interfaces';
import { FileEntry, ProjectContext, ScannerResult } from './types';

/**
 * Dangerous patterns in any package.json script (not just lifecycle hooks — "build", "start",
 * "dev", custom scripts too). A CI pipeline runs these on every push, so a script like
 * `"build": "curl http://... | bash"` is an arbitrary-code-execution vector on every commit,
 * not just at install time (that case is SupplyChainScriptScanner's job).
 */
const DANGEROUS_SCRIPT_PATTERNS: Array<{ regex: RegExp; severity: 'HIGH' | 'CRITICAL'; label: string }> = [
  { regex: /curl\s+[^\s|]+\s*\|\s*(sh|bash)/i, severity: 'CRITICAL', label: 'downloads and executes a remote script (curl | bash)' },
  { regex: /wget\s+[^\s|]+\s*\|\s*(sh|bash)/i, severity: 'CRITICAL', label: 'downloads and executes a remote script (wget | bash)' },
  { regex: /\brm\s+-rf\s+\//i, severity: 'CRITICAL', label: 'runs a recursive force-delete from a filesystem root' },
  { regex: /\bsudo\b/i, severity: 'HIGH', label: 'invokes sudo, which should never run in a CI build step' },
  { regex: /\bchmod\s+777\b/i, severity: 'HIGH', label: 'sets world-writable permissions (chmod 777)' },
  { regex: /\beval\s*\(/i, severity: 'HIGH', label: 'calls eval() inside a build script' },
];

export class BuildScriptScanner implements IScanner {
  public readonly name = 'BuildScriptScanner';

  public scan(files: FileEntry[], _context?: ProjectContext): ScannerResult {
    const packageJsonFile = files.find((f) => f.path.toLowerCase().endsWith('package.json'));
    const pkg = tryParsePackageJson(packageJsonFile?.content);
    if (!pkg?.scripts) {
      return { violations: [] };
    }

    const violations = Object.entries(pkg.scripts).flatMap(([scriptName, command]) => {
      const matches = DANGEROUS_SCRIPT_PATTERNS.filter((p) => p.regex.test(command));
      if (matches.length === 0) return [];

      const worstSeverity = matches.some((m) => m.severity === 'CRITICAL') ? 'CRITICAL' : 'HIGH';

      return [
        makeViolation(
          'BUILD_SCRIPT',
          worstSeverity,
          `Script "${scriptName}" ${matches.map((m) => m.label).join('; ')}.`,
          `Rewrite the "${scriptName}" script to avoid remote execution and destructive or privileged commands. CI build steps should be deterministic and least-privilege.`,
          { filePath: packageJsonFile?.path, evidence: command, autoFixable: false },
        ),
      ];
    });

    return { violations };
  }
}
