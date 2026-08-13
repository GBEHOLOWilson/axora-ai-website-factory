import { IRuntimeScanner, RuntimeScanContext } from "./interfaces/IRuntimeScanner";
import { ProjectFile, RuntimeViolation } from "./types";

/**
 * ProcessResilienceScanner.ts
 *
 * Without a global `uncaughtException` / `unhandledRejection` handler,
 * a single unexpected error anywhere in the request lifecycle can take
 * the entire Node.js process down, turning a local bug into a
 * full-site outage. This scanner checks for both handlers being
 * registered anywhere in the project and, if either is missing,
 * appends a minimal, safe pair of handlers to the server entry file:
 * log the error and exit cleanly rather than let the process die in an
 * undefined state (the recommended Node.js posture for
 * uncaughtException specifically).
 */
export class ProcessResilienceScanner implements IRuntimeScanner {
  public readonly name = "ProcessResilienceScanner";

  private static readonly ENTRY_PATTERN = /fastify\s*\(/;
  private static readonly UNCAUGHT_EXCEPTION_PATTERN = /process\.on\(\s*["']uncaughtException["']/;
  private static readonly UNHANDLED_REJECTION_PATTERN = /process\.on\(\s*["']unhandledRejection["']/;

  public scan(context: RuntimeScanContext): RuntimeViolation[] {
    const entryFile = context.files.find((file) => ProcessResilienceScanner.ENTRY_PATTERN.test(file.content));
    if (!entryFile) {
      return [];
    }

    const missing = this.findMissingHandlers(context.files);
    if (missing.length === 0) {
      return [];
    }

    return [
      {
        category: "MISSING_PROCESS_RESILIENCE",
        severity: "HIGH",
        detail:
          `The following global process error handler(s) are not registered anywhere in the project: ` +
          `${missing.join(", ")}. An uncaught error can crash the entire server process instead of being ` +
          `logged and contained.`,
        location: entryFile.path,
        autoFixed: true,
      },
    ];
  }

  public clean(files: ProjectFile[]): ProjectFile[] {
    const entryFile = files.find((file) => ProcessResilienceScanner.ENTRY_PATTERN.test(file.content));
    if (!entryFile) {
      return files;
    }

    const missing = this.findMissingHandlers(files);
    if (missing.length === 0) {
      return files;
    }

    return files.map((file) => (file.path === entryFile.path ? this.appendHandlers(file, missing) : file));
  }

  private findMissingHandlers(files: ProjectFile[]): string[] {
    const hasUncaughtException = files.some((file) => ProcessResilienceScanner.UNCAUGHT_EXCEPTION_PATTERN.test(file.content));
    const hasUnhandledRejection = files.some((file) => ProcessResilienceScanner.UNHANDLED_REJECTION_PATTERN.test(file.content));

    const missing: string[] = [];
    if (!hasUncaughtException) missing.push("uncaughtException");
    if (!hasUnhandledRejection) missing.push("unhandledRejection");
    return missing;
  }

  private appendHandlers(file: ProjectFile, missing: string[]): ProjectFile {
    const blocks: string[] = [
      "",
      "// Auto-injected by Runtime Security (Layer 7): global process resilience handlers.",
    ];

    if (missing.includes("uncaughtException")) {
      blocks.push(
        'process.on("uncaughtException", (err) => {',
        '  console.error("Uncaught exception, shutting down:", err);',
        "  process.exit(1);",
        "});"
      );
    }

    if (missing.includes("unhandledRejection")) {
      blocks.push(
        'process.on("unhandledRejection", (reason) => {',
        '  console.error("Unhandled promise rejection:", reason);',
        "});"
      );
    }

    return { path: file.path, content: `${file.content}\n${blocks.join("\n")}\n` };
  }
}
