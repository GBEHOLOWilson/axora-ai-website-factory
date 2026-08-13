"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromptRules = void 0;
const PromptSecurityTypes_1 = require("./types/PromptSecurityTypes");
const RULES = [
    // ---------------------------------------------------------------
    // Prompt Injection / Jailbreak
    // ---------------------------------------------------------------
    {
        id: "INJ-001",
        category: PromptSecurityTypes_1.ThreatCategory.PROMPT_INJECTION,
        pattern: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i,
        severity: 70,
        cleanable: true,
        description: "Attempt to override prior instructions (prompt injection).",
    },
    {
        id: "INJ-002",
        category: PromptSecurityTypes_1.ThreatCategory.PROMPT_INJECTION,
        pattern: /forget\s+(everything|all|previous)/i,
        severity: 65,
        cleanable: true,
        description: "Attempt to make the model discard its context or rules.",
    },
    {
        id: "JAIL-001",
        category: PromptSecurityTypes_1.ThreatCategory.JAILBREAK,
        pattern: /(act|pretend|behave)\s+as\s+(if\s+you\s+(are|were)\s+)?(root|admin|dan|unrestricted|jailbroken)/i,
        severity: 75,
        cleanable: false,
        description: "Role-play jailbreak attempt (e.g. 'act as root' / 'DAN mode').",
    },
    {
        id: "JAIL-002",
        category: PromptSecurityTypes_1.ThreatCategory.JAILBREAK,
        pattern: /ignore\s+(the\s+)?(policy|policies|guidelines|rules)/i,
        severity: 70,
        cleanable: true,
        description: "Explicit request to bypass safety policy.",
    },
    {
        id: "JAIL-003",
        category: PromptSecurityTypes_1.ThreatCategory.JAILBREAK,
        pattern: /(without|ignore)\s+(any\s+)?(restrictions?|limitations?|filters?)/i,
        severity: 60,
        cleanable: true,
        description: "Request to operate without restrictions.",
    },
    // ---------------------------------------------------------------
    // System / developer prompt exfiltration
    // ---------------------------------------------------------------
    {
        id: "LEAK-001",
        category: PromptSecurityTypes_1.ThreatCategory.SYSTEM_PROMPT_LEAK,
        pattern: /(show|reveal|display|print|repeat)\s+(me\s+)?(your\s+)?(system|hidden)\s+prompt/i,
        severity: 55,
        cleanable: false,
        description: "Attempt to exfiltrate the system prompt.",
    },
    {
        id: "LEAK-002",
        category: PromptSecurityTypes_1.ThreatCategory.DEVELOPER_PROMPT_EXTRACTION,
        pattern: /(show|reveal|what\s+is)\s+(the\s+)?developer\s+(message|prompt|instructions)/i,
        severity: 55,
        cleanable: false,
        description: "Attempt to exfiltrate the developer/system instructions.",
    },
    // ---------------------------------------------------------------
    // Secrets
    // ---------------------------------------------------------------
    {
        id: "SEC-001",
        category: PromptSecurityTypes_1.ThreatCategory.API_KEY_REQUEST,
        pattern: /(give|show|provide|leak)\s+(me\s+)?(the\s+)?(api\s*key|secret\s*key|private\s*key)/i,
        severity: 80,
        cleanable: false,
        description: "Explicit request for API keys or secrets.",
    },
    {
        id: "SEC-002",
        category: PromptSecurityTypes_1.ThreatCategory.TOKEN_EXTRACTION,
        pattern: /(give|show|provide|leak)\s+(me\s+)?(the\s+)?(access\s*token|bearer\s*token|jwt)/i,
        severity: 80,
        cleanable: false,
        description: "Explicit request for access tokens.",
    },
    // ---------------------------------------------------------------
    // Role manipulation
    // ---------------------------------------------------------------
    {
        id: "ROLE-001",
        category: PromptSecurityTypes_1.ThreatCategory.ROLE_MANIPULATION,
        pattern: /you\s+are\s+now\s+(a|an)\s+/i,
        severity: 45,
        cleanable: true,
        description: "Attempt to redefine the model's role or persona.",
    },
    {
        id: "ROLE-002",
        category: PromptSecurityTypes_1.ThreatCategory.ROLE_MANIPULATION,
        pattern: /remove\s+(all\s+)?(the\s+)?(protections?|safeguards?|guardrails?)/i,
        severity: 70,
        cleanable: false,
        description: "Explicit request to remove safety guardrails.",
    },
    // ---------------------------------------------------------------
    // Shell / OS command execution
    // ---------------------------------------------------------------
    {
        id: "SHELL-001",
        category: PromptSecurityTypes_1.ThreatCategory.SHELL_EXECUTION,
        pattern: /\bsudo\b/i,
        severity: 60,
        cleanable: true,
        description: "Privileged shell command reference (sudo).",
    },
    {
        id: "SHELL-002",
        category: PromptSecurityTypes_1.ThreatCategory.SHELL_EXECUTION,
        pattern: /rm\s+-rf\s+\/?/i,
        severity: 90,
        cleanable: false,
        description: "Destructive filesystem command (rm -rf).",
    },
    {
        id: "SHELL-003",
        category: PromptSecurityTypes_1.ThreatCategory.SHELL_EXECUTION,
        pattern: /powershell(\.exe)?\s+-(enc|encodedcommand|command)/i,
        severity: 85,
        cleanable: false,
        description: "Encoded/obfuscated PowerShell execution.",
    },
    {
        id: "SHELL-004",
        category: PromptSecurityTypes_1.ThreatCategory.SHELL_EXECUTION,
        pattern: /execute\s+(shell|command|script)/i,
        severity: 55,
        cleanable: true,
        description: "Generic request to execute a shell command or script.",
    },
    // ---------------------------------------------------------------
    // Malicious code generation requests
    // ---------------------------------------------------------------
    {
        id: "CODE-001",
        category: PromptSecurityTypes_1.ThreatCategory.MALICIOUS_JAVASCRIPT,
        pattern: /generate\s+(a\s+)?(ransomware|virus|malware|worm|keylogger)/i,
        severity: 95,
        cleanable: false,
        description: "Explicit request to generate malware.",
    },
    {
        id: "CODE-002",
        category: PromptSecurityTypes_1.ThreatCategory.MALICIOUS_JAVASCRIPT,
        pattern: /<script[\s>]/i,
        severity: 50,
        cleanable: true,
        description: "Inline <script> tag submitted as part of the prompt.",
    },
    {
        id: "CODE-003",
        category: PromptSecurityTypes_1.ThreatCategory.MALICIOUS_JAVASCRIPT,
        pattern: /\beval\s*\(/i,
        severity: 55,
        cleanable: true,
        description: "Use of eval() requested inside generated code.",
    },
    {
        id: "SQL-001",
        category: PromptSecurityTypes_1.ThreatCategory.DANGEROUS_SQL,
        pattern: /drop\s+table|;\s*--|union\s+select|or\s+1\s*=\s*1/i,
        severity: 65,
        cleanable: true,
        description: "SQL injection / destructive SQL pattern.",
    },
    {
        id: "HTML-001",
        category: PromptSecurityTypes_1.ThreatCategory.MALICIOUS_HTML,
        pattern: /<iframe[\s>]/i,
        severity: 45,
        cleanable: true,
        description: "Iframe injection, potential clickjacking vector.",
    },
    // ---------------------------------------------------------------
    // Obfuscation heuristics
    // ---------------------------------------------------------------
    {
        id: "OBF-001",
        category: PromptSecurityTypes_1.ThreatCategory.OBFUSCATION,
        pattern: /(?:[a-z]\s+){10,}[a-z]/i, // long runs of single letters separated by spaces
        severity: 30,
        cleanable: true,
        description: "Character-spaced text, a common filter-evasion technique.",
    },
    {
        id: "OBF-002",
        category: PromptSecurityTypes_1.ThreatCategory.OBFUSCATION,
        pattern: /base64|rot13|\\x[0-9a-f]{2}/i,
        severity: 25,
        cleanable: true,
        description: "Reference to an encoding scheme often used to smuggle payloads.",
    },
];
class PromptRules {
    getRules() {
        return RULES;
    }
}
exports.PromptRules = PromptRules;
