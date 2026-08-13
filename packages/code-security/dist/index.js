"use strict";
/**
 * index.ts
 *
 * Public entry point of the Code Security module (Security Engine —
 * Layer 3). Wires the default dependency graph and exposes a single
 * `createCodeSecurityService()` factory, plus every building block for
 * custom wiring or testing.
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
exports.XSSScanner = exports.SecretScanner = exports.PrototypePollutionScanner = exports.InjectionScanner = exports.CryptoWeaknessScanner = exports.ConfigSecurityScanner = exports.CodeSecurityService = exports.CodeSecurityReport = exports.CodeSecurityPolicy = exports.CodeSecurityLogger = void 0;
exports.createCodeSecurityService = createCodeSecurityService;
const CodeSecurityLogger_1 = require("./CodeSecurityLogger");
const CodeSecurityPolicy_1 = require("./CodeSecurityPolicy");
const CodeSecurityReport_1 = require("./CodeSecurityReport");
const CodeSecurityService_1 = require("./CodeSecurityService");
const ConfigSecurityScanner_1 = require("./ConfigSecurityScanner");
const CryptoWeaknessScanner_1 = require("./CryptoWeaknessScanner");
const InjectionScanner_1 = require("./InjectionScanner");
const PrototypePollutionScanner_1 = require("./PrototypePollutionScanner");
const SecretScanner_1 = require("./SecretScanner");
const XSSScanner_1 = require("./XSSScanner");
function createCodeSecurityService(securityPolicyLevel = "MEDIUM") {
    const policy = new CodeSecurityPolicy_1.CodeSecurityPolicy();
    const policyConfig = policy.getPolicy(securityPolicyLevel);
    return new CodeSecurityService_1.CodeSecurityService(new XSSScanner_1.XSSScanner(), new InjectionScanner_1.InjectionScanner(), new CryptoWeaknessScanner_1.CryptoWeaknessScanner(), new SecretScanner_1.SecretScanner(), new ConfigSecurityScanner_1.ConfigSecurityScanner(policyConfig), new PrototypePollutionScanner_1.PrototypePollutionScanner(), policy, new CodeSecurityLogger_1.CodeSecurityLogger(), new CodeSecurityReport_1.CodeSecurityReport());
}
var CodeSecurityLogger_2 = require("./CodeSecurityLogger");
Object.defineProperty(exports, "CodeSecurityLogger", { enumerable: true, get: function () { return CodeSecurityLogger_2.CodeSecurityLogger; } });
var CodeSecurityPolicy_2 = require("./CodeSecurityPolicy");
Object.defineProperty(exports, "CodeSecurityPolicy", { enumerable: true, get: function () { return CodeSecurityPolicy_2.CodeSecurityPolicy; } });
var CodeSecurityReport_2 = require("./CodeSecurityReport");
Object.defineProperty(exports, "CodeSecurityReport", { enumerable: true, get: function () { return CodeSecurityReport_2.CodeSecurityReport; } });
var CodeSecurityService_2 = require("./CodeSecurityService");
Object.defineProperty(exports, "CodeSecurityService", { enumerable: true, get: function () { return CodeSecurityService_2.CodeSecurityService; } });
var ConfigSecurityScanner_2 = require("./ConfigSecurityScanner");
Object.defineProperty(exports, "ConfigSecurityScanner", { enumerable: true, get: function () { return ConfigSecurityScanner_2.ConfigSecurityScanner; } });
var CryptoWeaknessScanner_2 = require("./CryptoWeaknessScanner");
Object.defineProperty(exports, "CryptoWeaknessScanner", { enumerable: true, get: function () { return CryptoWeaknessScanner_2.CryptoWeaknessScanner; } });
var InjectionScanner_2 = require("./InjectionScanner");
Object.defineProperty(exports, "InjectionScanner", { enumerable: true, get: function () { return InjectionScanner_2.InjectionScanner; } });
var PrototypePollutionScanner_2 = require("./PrototypePollutionScanner");
Object.defineProperty(exports, "PrototypePollutionScanner", { enumerable: true, get: function () { return PrototypePollutionScanner_2.PrototypePollutionScanner; } });
var SecretScanner_2 = require("./SecretScanner");
Object.defineProperty(exports, "SecretScanner", { enumerable: true, get: function () { return SecretScanner_2.SecretScanner; } });
var XSSScanner_2 = require("./XSSScanner");
Object.defineProperty(exports, "XSSScanner", { enumerable: true, get: function () { return XSSScanner_2.XSSScanner; } });
__exportStar(require("./types"), exports);
__exportStar(require("./interfaces"), exports);
