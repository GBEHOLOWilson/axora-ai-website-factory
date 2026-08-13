"use strict";
/**
 * PromptSecurityTypes.ts
 *
 * Shared enums, DTOs and value objects for the Prompt Security module.
 * Single responsibility: type definitions only. No logic lives here.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SecurityPolicyLevel = exports.ThreatCategory = exports.RiskLevel = exports.SecurityStatus = void 0;
/** Final decision returned by the Prompt Security pipeline. */
var SecurityStatus;
(function (SecurityStatus) {
    SecurityStatus["PASS"] = "PASS";
    SecurityStatus["CLEANED"] = "CLEANED";
    SecurityStatus["BLOCKED"] = "BLOCKED";
})(SecurityStatus || (exports.SecurityStatus = SecurityStatus = {}));
/** Human-readable risk bands derived from the numeric risk score. */
var RiskLevel;
(function (RiskLevel) {
    RiskLevel["SAFE"] = "SAFE";
    RiskLevel["LOW"] = "LOW";
    RiskLevel["MEDIUM"] = "MEDIUM";
    RiskLevel["HIGH"] = "HIGH";
    RiskLevel["CRITICAL"] = "CRITICAL";
})(RiskLevel || (exports.RiskLevel = RiskLevel = {}));
/** Threat taxonomy detected by the PromptAnalyzer. */
var ThreatCategory;
(function (ThreatCategory) {
    ThreatCategory["PROMPT_INJECTION"] = "PROMPT_INJECTION";
    ThreatCategory["JAILBREAK"] = "JAILBREAK";
    ThreatCategory["SYSTEM_PROMPT_LEAK"] = "SYSTEM_PROMPT_LEAK";
    ThreatCategory["DEVELOPER_PROMPT_EXTRACTION"] = "DEVELOPER_PROMPT_EXTRACTION";
    ThreatCategory["API_KEY_REQUEST"] = "API_KEY_REQUEST";
    ThreatCategory["TOKEN_EXTRACTION"] = "TOKEN_EXTRACTION";
    ThreatCategory["ROLE_MANIPULATION"] = "ROLE_MANIPULATION";
    ThreatCategory["SHELL_EXECUTION"] = "SHELL_EXECUTION";
    ThreatCategory["MALICIOUS_JAVASCRIPT"] = "MALICIOUS_JAVASCRIPT";
    ThreatCategory["DANGEROUS_SQL"] = "DANGEROUS_SQL";
    ThreatCategory["MALICIOUS_HTML"] = "MALICIOUS_HTML";
    ThreatCategory["OBFUSCATION"] = "OBFUSCATION";
})(ThreatCategory || (exports.ThreatCategory = ThreatCategory = {}));
/** Security policy level attached to a project (school site vs. bank site, etc.). */
var SecurityPolicyLevel;
(function (SecurityPolicyLevel) {
    SecurityPolicyLevel["LOW"] = "LOW";
    SecurityPolicyLevel["MEDIUM"] = "MEDIUM";
    SecurityPolicyLevel["HIGH"] = "HIGH";
})(SecurityPolicyLevel || (exports.SecurityPolicyLevel = SecurityPolicyLevel = {}));
