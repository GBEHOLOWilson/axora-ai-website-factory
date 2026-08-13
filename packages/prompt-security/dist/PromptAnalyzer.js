"use strict";
/**
 * PromptAnalyzer.ts
 *
 * Single responsibility: scan a raw prompt against the rule set and
 * return every threat found. No scoring, no cleaning, no decision —
 * that belongs to PromptRiskScore, PromptCleaner and
 * PromptSecurityService respectively.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromptAnalyzer = void 0;
class PromptAnalyzer {
    constructor(rules) {
        this.rules = rules;
    }
    analyze(prompt) {
        const threats = [];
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
exports.PromptAnalyzer = PromptAnalyzer;
