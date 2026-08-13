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
export declare class PromptAnalyzer implements IPromptAnalyzer {
    private readonly rules;
    constructor(rules: IPromptRules);
    analyze(prompt: string): DetectedThreatDto[];
}
