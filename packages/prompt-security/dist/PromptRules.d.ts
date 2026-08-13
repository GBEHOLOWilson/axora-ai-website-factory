/**
 * PromptRules.ts
 *
 * Single responsibility: hold the detection rule set.
 * Adding, removing or tuning a rule must never require touching
 * PromptAnalyzer, PromptCleaner or PromptSecurityService.
 *
 * For a hackathon MVP these rules live in code as a typed constant.
 * In production this should be externalised to a JSON/YAML file (or a
 * config service) so rules can evolve without a redeploy — the shape
 * of PromptRuleDefinition is designed to serialise 1:1 to JSON, the
 * only exception being `pattern`, which would be stored as a string
 * and compiled to RegExp at load time.
 */
import { IPromptRules } from "./interfaces";
import { PromptRuleDefinition } from "./types/PromptSecurityTypes";
export declare class PromptRules implements IPromptRules {
    getRules(): PromptRuleDefinition[];
}
