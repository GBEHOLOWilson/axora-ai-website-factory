"use strict";
/**
 * index.ts
 *
 * Public entry point of the AI Output Validation module (Security
 * Engine — Layer 2). Wires up the default dependency graph and exposes
 * a single `createAIOutputValidationService()` factory, plus every
 * type/class a caller might need to assemble a custom graph (e.g. to
 * inject a real npm registry lookup in production instead of the
 * offline allowlist).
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
exports.StructureValidator = exports.SecretScanner = exports.DEFAULT_PROJECT_SCHEMA = exports.SchemaValidator = exports.OutputSizeGuard = exports.OutputReport = exports.OutputPolicy = exports.OutputLogger = exports.createAllowlistChecker = exports.DependencyGuard = exports.ContentSecurityScanner = exports.AIOutputValidationService = void 0;
exports.createAIOutputValidationService = createAIOutputValidationService;
const AIOutputValidationService_1 = require("./AIOutputValidationService");
const ContentSecurityScanner_1 = require("./ContentSecurityScanner");
const DependencyGuard_1 = require("./DependencyGuard");
const OutputLogger_1 = require("./OutputLogger");
const OutputPolicy_1 = require("./OutputPolicy");
const OutputReport_1 = require("./OutputReport");
const OutputSizeGuard_1 = require("./OutputSizeGuard");
const SchemaValidator_1 = require("./SchemaValidator");
const SecretScanner_1 = require("./SecretScanner");
const StructureValidator_1 = require("./StructureValidator");
function createAIOutputValidationService(securityPolicyLevel = "MEDIUM", packageExistenceChecker) {
    const policy = new OutputPolicy_1.OutputPolicy();
    const policyConfig = policy.getPolicy(securityPolicyLevel);
    return new AIOutputValidationService_1.AIOutputValidationService(new SchemaValidator_1.SchemaValidator(), new ContentSecurityScanner_1.ContentSecurityScanner(), new SecretScanner_1.SecretScanner(), new DependencyGuard_1.DependencyGuard(policyConfig, packageExistenceChecker ?? (0, DependencyGuard_1.createAllowlistChecker)(policyConfig.dependencyAllowlist)), new StructureValidator_1.StructureValidator(), new OutputSizeGuard_1.OutputSizeGuard(policyConfig), policy, new OutputLogger_1.OutputLogger(), new OutputReport_1.OutputReport());
}
// Re-export building blocks for custom wiring / testing.
var AIOutputValidationService_2 = require("./AIOutputValidationService");
Object.defineProperty(exports, "AIOutputValidationService", { enumerable: true, get: function () { return AIOutputValidationService_2.AIOutputValidationService; } });
var ContentSecurityScanner_2 = require("./ContentSecurityScanner");
Object.defineProperty(exports, "ContentSecurityScanner", { enumerable: true, get: function () { return ContentSecurityScanner_2.ContentSecurityScanner; } });
var DependencyGuard_2 = require("./DependencyGuard");
Object.defineProperty(exports, "DependencyGuard", { enumerable: true, get: function () { return DependencyGuard_2.DependencyGuard; } });
Object.defineProperty(exports, "createAllowlistChecker", { enumerable: true, get: function () { return DependencyGuard_2.createAllowlistChecker; } });
var OutputLogger_2 = require("./OutputLogger");
Object.defineProperty(exports, "OutputLogger", { enumerable: true, get: function () { return OutputLogger_2.OutputLogger; } });
var OutputPolicy_2 = require("./OutputPolicy");
Object.defineProperty(exports, "OutputPolicy", { enumerable: true, get: function () { return OutputPolicy_2.OutputPolicy; } });
var OutputReport_2 = require("./OutputReport");
Object.defineProperty(exports, "OutputReport", { enumerable: true, get: function () { return OutputReport_2.OutputReport; } });
var OutputSizeGuard_2 = require("./OutputSizeGuard");
Object.defineProperty(exports, "OutputSizeGuard", { enumerable: true, get: function () { return OutputSizeGuard_2.OutputSizeGuard; } });
var SchemaValidator_2 = require("./SchemaValidator");
Object.defineProperty(exports, "SchemaValidator", { enumerable: true, get: function () { return SchemaValidator_2.SchemaValidator; } });
Object.defineProperty(exports, "DEFAULT_PROJECT_SCHEMA", { enumerable: true, get: function () { return SchemaValidator_2.DEFAULT_PROJECT_SCHEMA; } });
var SecretScanner_2 = require("./SecretScanner");
Object.defineProperty(exports, "SecretScanner", { enumerable: true, get: function () { return SecretScanner_2.SecretScanner; } });
var StructureValidator_2 = require("./StructureValidator");
Object.defineProperty(exports, "StructureValidator", { enumerable: true, get: function () { return StructureValidator_2.StructureValidator; } });
__exportStar(require("./types"), exports);
__exportStar(require("./interfaces"), exports);
