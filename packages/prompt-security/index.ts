/**
 * index.ts
 *
 * Public entry point of the prompt-security module.
 *
 * Downstream code (the AI Gateway) should only ever import from this
 * file — internal files are implementation detail and may change
 * without breaking consumers, as long as this surface stays stable.
 */

export * from "./types/PromptSecurityTypes";
export * from "./interfaces";

export { PromptRules } from "./PromptRules";
export { PromptAnalyzer } from "./PromptAnalyzer";
export { PromptCleaner } from "./PromptCleaner";
export { PromptPolicy } from "./PromptPolicy";
export { PromptRiskScore } from "./PromptRiskScore";
export { PromptLogger } from "./PromptLogger";
export { PromptReport } from "./PromptReport";
export { PromptSecurityService } from "./PromptSecurityService";

import { PromptAnalyzer } from "./PromptAnalyzer";
import { PromptCleaner } from "./PromptCleaner";
import { PromptLogger } from "./PromptLogger";
import { PromptPolicy } from "./PromptPolicy";
import { PromptReport } from "./PromptReport";
import { PromptRiskScore } from "./PromptRiskScore";
import { PromptRules } from "./PromptRules";
import { PromptSecurityService } from "./PromptSecurityService";
import { IPromptSecurityService } from "./interfaces";

/**
 * Factory that wires the default production implementation together.
 * No DI framework is used (keeps the hackathon MVP dependency-light);
 * this single function is the composition root for the module.
 */
export function createPromptSecurityService(): IPromptSecurityService {
  const rules = new PromptRules();
  const analyzer = new PromptAnalyzer(rules);
  const cleaner = new PromptCleaner();
  const policy = new PromptPolicy();
  const riskScore = new PromptRiskScore();
  const logger = new PromptLogger();
  const report = new PromptReport();

  return new PromptSecurityService(
    analyzer,
    cleaner,
    policy,
    riskScore,
    logger,
    report,
  );
}
