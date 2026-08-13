/**
 * PromptAnalyzer.ts
 *
 * Single responsibility: scan a raw prompt against the rule set and
 * return every threat found. No scoring, no cleaning, no decision —
 * that belongs to PromptRiskScore, PromptCleaner and
 * PromptSecurityService respectively.
 */

import { IPromptAnalyzer, IPromptRules } from "./interfaces";
import { DetectedThreatDto } from "./types/PromptSecurityTypes";

export class PromptAnalyzer implements IPromptAnalyzer {
  constructor(private readonly rules: IPromptRules) {}

  public analyze(prompt: string): DetectedThreatDto[] {
    const threats: DetectedThreatDto[] = [];

    if (!prompt || prompt.trim().length === 0) {
      return threats;
    }

    for (const rule of this.rules.getRules()) {
      const match = prompt.match(rule.pattern);
      if (match) {
        threats.push({
          category: rule.category,
          pattern: rule.id,
          matchedText: match[0],
          severity: rule.severity,
          cleanable: rule.cleanable,
          description: rule.description,
        });
      }
    }

    return threats;
  }
}
