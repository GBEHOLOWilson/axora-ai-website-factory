"use strict";
/**
 * index.ts
 *
 * Public entry point of the prompt-security module.
 *
 * Downstream code (the AI Gateway) should only ever import from this
 * file — internal files are implementation detail and may change
 * without breaking consumers, as long as this surface stays stable.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromptSecurityService = exports.PromptReport = exports.PromptLogger = exports.PromptRiskScore = exports.PromptPolicy = exports.PromptCleaner = exports.PromptAnalyzer = exports.PromptRules = void 0;
exports.createPromptSecurityService = createPromptSecurityService;
__exportStar(require("./types/PromptSecurityTypes"), exports);
__exportStar(require("./interfaces"), exports);
var PromptRules_1 = require("./PromptRules");
Object.defineProperty(exports, "PromptRules", { enumerable: true, get: function () { return PromptRules_1.PromptRules; } });
var PromptAnalyzer_1 = require("./PromptAnalyzer");
Object.defineProperty(exports, "PromptAnalyzer", { enumerable: true, get: function () { return PromptAnalyzer_1.PromptAnalyzer; } });
var PromptCleaner_1 = require("./PromptCleaner");
Object.defineProperty(exports, "PromptCleaner", { enumerable: true, get: function () { return PromptCleaner_1.PromptCleaner; } });
var PromptPolicy_1 = require("./PromptPolicy");
Object.defineProperty(exports, "PromptPolicy", { enumerable: true, get: function () { return PromptPolicy_1.PromptPolicy; } });
var PromptRiskScore_1 = require("./PromptRiskScore");
Object.defineProperty(exports, "PromptRiskScore", { enumerable: true, get: function () { return PromptRiskScore_1.PromptRiskScore; } });
var PromptLogger_1 = require("./PromptLogger");
Object.defineProperty(exports, "PromptLogger", { enumerable: true, get: function () { return PromptLogger_1.PromptLogger; } });
var PromptReport_1 = require("./PromptReport");
Object.defineProperty(exports, "PromptReport", { enumerable: true, get: function () { return PromptReport_1.PromptReport; } });
var PromptSecurityService_1 = require("./PromptSecurityService");
Object.defineProperty(exports, "PromptSecurityService", { enumerable: true, get: function () { return PromptSecurityService_1.PromptSecurityService; } });
const PromptAnalyzer_2 = require("./PromptAnalyzer");
const PromptCleaner_2 = require("./PromptCleaner");
const PromptLogger_2 = require("./PromptLogger");
const PromptPolicy_2 = require("./PromptPolicy");
const PromptReport_2 = require("./PromptReport");
const PromptRiskScore_2 = require("./PromptRiskScore");
const PromptRules_2 = require("./PromptRules");
const PromptSecurityService_2 = require("./PromptSecurityService");
/**
 * Factory that wires the default production implementation together.
 * No DI framework is used (keeps the hackathon MVP dependency-light);
 * this single function is the composition root for the module.
 */
function createPromptSecurityService() {
    const rules = new PromptRules_2.PromptRules();
    const analyzer = new PromptAnalyzer_2.PromptAnalyzer(rules);
    const cleaner = new PromptCleaner_2.PromptCleaner();
    const policy = new PromptPolicy_2.PromptPolicy();
    const riskScore = new PromptRiskScore_2.PromptRiskScore();
    const logger = new PromptLogger_2.PromptLogger();
    const report = new PromptReport_2.PromptReport();
    return new PromptSecurityService_2.PromptSecurityService(analyzer, cleaner, policy, riskScore, logger, report);
}
