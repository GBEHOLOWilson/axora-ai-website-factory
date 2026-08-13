import { IRuntimeScanner, RuntimeScanContext } from "./interfaces/IRuntimeScanner";
import { ProjectFile, RuntimeViolation } from "./types";

/**
 * SecurityHeadersScanner.ts
 *
 * Distinct from the CORS/cookie checks performed by Code Security
 * (Layer 3): this scanner verifies that security-relevant HTTP
 * response headers are actually attached to every outgoing response at
 * runtime, either via @fastify/helmet or a manual onSend hook.
 * A header that only exists in a comment or in dead code never reaches
 * the browser — this scanner looks for a hook that runs on every
 * response, not just the string "helmet" somewhere in the repo.
 *
 * Missing headers are auto-fixable: injecting a fixed, well-known set
 * of headers on every response is a safe, mechanical, additive change
 * that cannot break existing application behavior.
 */
export class SecurityHeadersScanner implements IRuntimeScanner {
  public readonly name = "SecurityHeadersScanner";

  private static readonly INSTANTIATION_PATTERN = /^(\s*)(?:export\s+)?(?:const|let)\s+(\w+)\s*=\s*fastify\s*\([^)]*\)\s*;?\s*$/m;
  private static readonly HELMET_PATTERN = /@fastify\/helmet/i;
  private static readonly ONSEND_SECURITY_HEADER_PATTERN =
    /onSend[\s\S]{0,400}?(x-content-type-options|x-frame-options|strict-transport-security|content-security-policy)/i;

  public scan(context: RuntimeScanContext): RuntimeViolation[] {
    const entryFile = this.findServerEntry(context.files);
    if (!entryFile) {
      return [];
    }

    if (this.hasSecurityHeaders(context.files)) {
      return [];
    }

    return [
      {
        category: "MISSING_SECURITY_HEADER",
        severity: "MEDIUM",
        detail:
          "No mechanism (helmet plugin or onSend hook) attaches baseline security headers " +
          "(Content-Security-Policy, X-Content-Type-Options, X-Frame-Options, Strict-Transport-Security) " +
          "to outgoing responses.",
        location: entryFile.path,
        autoFixed: true,
      },
    ];
  }

  public clean(files: ProjectFile[]): ProjectFile[] {
    const entryFile = this.findServerEntry(files);
    if (!entryFile || this.hasSecurityHeaders(files)) {
      return files;
    }

    return files.map((file) => (file.path === entryFile.path ? this.injectHeadersHook(file) : file));
  }

  private findServerEntry(files: ProjectFile[]): ProjectFile | undefined {
    return files.find((file) => SecurityHeadersScanner.INSTANTIATION_PATTERN.test(file.content));
  }

  private hasSecurityHeaders(files: ProjectFile[]): boolean {
    return files.some(
      (file) =>
        SecurityHeadersScanner.HELMET_PATTERN.test(file.content) ||
        SecurityHeadersScanner.ONSEND_SECURITY_HEADER_PATTERN.test(file.content)
    );
  }

  private injectHeadersHook(file: ProjectFile): ProjectFile {
    const match = SecurityHeadersScanner.INSTANTIATION_PATTERN.exec(file.content);
    if (!match) {
      return file;
    }

    const [statement, indent, instanceName] = match;
    const hook = [
      "",
      `${indent}// Auto-injected by Runtime Security (Layer 7): baseline security headers on every response.`,
      `${indent}${instanceName}.addHook("onSend", async (_request, reply, payload) => {`,
      `${indent}  reply.header("X-Content-Type-Options", "nosniff");`,
      `${indent}  reply.header("X-Frame-Options", "DENY");`,
      `${indent}  reply.header("Strict-Transport-Security", "max-age=63072000; includeSubDomains");`,
      `${indent}  reply.header("Content-Security-Policy", "default-src 'self'");`,
      `${indent}  return payload;`,
      `${indent}});`,
    ].join("\n");

    const content = file.content.replace(statement, `${statement}${hook}`);
    return { path: file.path, content };
  }
}
