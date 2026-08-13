import { makeViolation } from './BuildSecurityUtils';
import { IScanner } from './interfaces';
import { FileEntry, ProjectContext, ScannerResult } from './types';

/** Prefixes that bundlers treat as "safe to inline into client JS" for React / Next / Vite / CRA stacks. */
const PUBLIC_PREFIXES = ['NEXT_PUBLIC_', 'REACT_APP_', 'VITE_', 'PUBLIC_'];

/** Substrings in a variable name that strongly suggest it holds a secret, not a public config value. */
const SECRET_NAME_HINTS = ['SECRET', 'API_KEY', 'APIKEY', 'TOKEN', 'PASSWORD', 'PRIVATE_KEY', 'ACCESS_KEY', 'CLIENT_SECRET', 'DATABASE_URL', 'DB_PASSWORD'];

const ENV_LINE = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm;

/**
 * This is the most React/Next.js-specific check in the whole Security Engine.
 *
 * A secret scanner that only looks at source code (Layer 2, and the re-pass in Layer 3) will
 * never catch this: the danger here is not that a key is hardcoded, it's that a perfectly
 * "clean-looking" environment variable is *named* with a public-bundler prefix, so the bundler
 * inlines its value into the JavaScript served to every visitor. The leak happens at build time,
 * not in the source.
 */
export class ClientSecretExposureScanner implements IScanner {
  public readonly name = 'ClientSecretExposureScanner';

  public scan(files: FileEntry[], _context?: ProjectContext): ScannerResult {
    const envFiles = files.filter((f) => /(^|\/)\.env(\.[a-z]+)?$/i.test(f.path));

    const fromEnvFiles = envFiles.flatMap((file) => this.scanEnvContent(file));

    // Also catch process.env.NEXT_PUBLIC_* / import.meta.env.VITE_* references directly in source,
    // in case the variable is only ever referenced in code and never listed in a committed .env file.
    const sourceFiles = files.filter((f) => /\.(ts|tsx|js|jsx)$/i.test(f.path) && !/(^|\/)\.env/i.test(f.path));
    const fromSource = sourceFiles.flatMap((file) => this.scanSourceReferences(file));

    return { violations: [...fromEnvFiles, ...fromSource] };
  }

  private scanEnvContent(file: FileEntry) {
    const violations = [];
    let match: RegExpExecArray | null;
    const regex = new RegExp(ENV_LINE);
    while ((match = regex.exec(file.content)) !== null) {
      const [, varName] = match;
      const prefix = PUBLIC_PREFIXES.find((p) => varName.startsWith(p));
      if (!prefix) continue;

      const bareName = varName.slice(prefix.length);
      const looksLikeSecret = SECRET_NAME_HINTS.some((hint) => bareName.toUpperCase().includes(hint));
      if (!looksLikeSecret) continue;

      violations.push(
        makeViolation(
          'CLIENT_SECRET_EXPOSURE',
          'CRITICAL',
          `"${varName}" uses the public prefix "${prefix}" but its name suggests it holds a secret. It will be inlined into the client-side JavaScript bundle and readable by anyone visiting the site.`,
          `Rename this variable without the "${prefix}" prefix and read it only on the server, or proxy the value through a backend endpoint instead of exposing it to the browser.`,
          { filePath: file.path, evidence: varName, autoFixable: false },
        ),
      );
    }
    return violations;
  }

  private scanSourceReferences(file: FileEntry) {
    const violations = [];
    const patterns = [
      /process\.env\.([A-Z0-9_]+)/g,
      /import\.meta\.env\.([A-Z0-9_]+)/g,
    ];

    for (const pattern of patterns) {
      let match: RegExpExecArray | null;
      const regex = new RegExp(pattern);
      while ((match = regex.exec(file.content)) !== null) {
        const varName = match[1];
        const prefix = PUBLIC_PREFIXES.find((p) => varName.startsWith(p));
        if (!prefix) continue;
        const bareName = varName.slice(prefix.length);
        const looksLikeSecret = SECRET_NAME_HINTS.some((hint) => bareName.toUpperCase().includes(hint));
        if (!looksLikeSecret) continue;

        violations.push(
          makeViolation(
            'CLIENT_SECRET_EXPOSURE',
            'CRITICAL',
            `Client-side code reads "${varName}" (public prefix "${prefix}") whose name suggests it holds a secret. Its value will ship inside the JavaScript bundle sent to every visitor.`,
            `Rename this variable without the "${prefix}" prefix and read it only on the server, or proxy the value through a backend endpoint instead of exposing it to the browser.`,
            { filePath: file.path, evidence: match[0], autoFixable: false },
          ),
        );
      }
    }
    return violations;
  }
}
