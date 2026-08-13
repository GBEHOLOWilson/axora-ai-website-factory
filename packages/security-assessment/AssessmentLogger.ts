import type { IAssessmentLogger } from "./interfaces/index.js";
import type { LayerName } from "./types/index.js";

/**
 * AssessmentLogger — single responsibility: emit one structured line per assessment run.
 * Kept behind IAssessmentLogger so tests inject a capturing stub instead of writing to stdout.
 */
export class ConsoleAssessmentLogger implements IAssessmentLogger {
  log(entry: {
    timestamp: string;
    projectId: string;
    verdict: string;
    globalRiskScore: number;
    blockingLayers: LayerName[];
    executionTimeMs: number;
  }): void {
    // eslint-disable-next-line no-console
    console.log(
      `[SecurityAssessment] ${entry.timestamp} project=${entry.projectId} ` +
        `verdict=${entry.verdict} globalRiskScore=${entry.globalRiskScore} ` +
        `blockingLayers=${entry.blockingLayers.join("|") || "none"} ` +
        `executionTimeMs=${entry.executionTimeMs}`
    );
  }
}
