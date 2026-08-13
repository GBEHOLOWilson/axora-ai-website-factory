"use strict";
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
exports.ProcessResilienceScanner = exports.PayloadLimitScanner = exports.ErrorLeakageScanner = exports.SecurityHeadersScanner = exports.RateLimitScanner = exports.RuntimeSecurityReportBuilder = exports.RuntimeSecurityLogger = exports.RuntimeRiskScore = exports.RuntimeSecurityPolicy = exports.RuntimeSecurityService = void 0;
exports.createRuntimeSecurityService = createRuntimeSecurityService;
const RuntimeSecurityService_1 = require("./RuntimeSecurityService");
const RuntimeSecurityPolicy_1 = require("./RuntimeSecurityPolicy");
const RuntimeRiskScore_1 = require("./RuntimeRiskScore");
const RuntimeSecurityLogger_1 = require("./RuntimeSecurityLogger");
const RuntimeSecurityReport_1 = require("./RuntimeSecurityReport");
const RateLimitScanner_1 = require("./RateLimitScanner");
const SecurityHeadersScanner_1 = require("./SecurityHeadersScanner");
const ErrorLeakageScanner_1 = require("./ErrorLeakageScanner");
const PayloadLimitScanner_1 = require("./PayloadLimitScanner");
const ProcessResilienceScanner_1 = require("./ProcessResilienceScanner");
__exportStar(require("./types"), exports);
__exportStar(require("./interfaces/IRuntimeScanner"), exports);
var RuntimeSecurityService_2 = require("./RuntimeSecurityService");
Object.defineProperty(exports, "RuntimeSecurityService", { enumerable: true, get: function () { return RuntimeSecurityService_2.RuntimeSecurityService; } });
var RuntimeSecurityPolicy_2 = require("./RuntimeSecurityPolicy");
Object.defineProperty(exports, "RuntimeSecurityPolicy", { enumerable: true, get: function () { return RuntimeSecurityPolicy_2.RuntimeSecurityPolicy; } });
var RuntimeRiskScore_2 = require("./RuntimeRiskScore");
Object.defineProperty(exports, "RuntimeRiskScore", { enumerable: true, get: function () { return RuntimeRiskScore_2.RuntimeRiskScore; } });
var RuntimeSecurityLogger_2 = require("./RuntimeSecurityLogger");
Object.defineProperty(exports, "RuntimeSecurityLogger", { enumerable: true, get: function () { return RuntimeSecurityLogger_2.RuntimeSecurityLogger; } });
var RuntimeSecurityReport_2 = require("./RuntimeSecurityReport");
Object.defineProperty(exports, "RuntimeSecurityReportBuilder", { enumerable: true, get: function () { return RuntimeSecurityReport_2.RuntimeSecurityReportBuilder; } });
var RateLimitScanner_2 = require("./RateLimitScanner");
Object.defineProperty(exports, "RateLimitScanner", { enumerable: true, get: function () { return RateLimitScanner_2.RateLimitScanner; } });
var SecurityHeadersScanner_2 = require("./SecurityHeadersScanner");
Object.defineProperty(exports, "SecurityHeadersScanner", { enumerable: true, get: function () { return SecurityHeadersScanner_2.SecurityHeadersScanner; } });
var ErrorLeakageScanner_2 = require("./ErrorLeakageScanner");
Object.defineProperty(exports, "ErrorLeakageScanner", { enumerable: true, get: function () { return ErrorLeakageScanner_2.ErrorLeakageScanner; } });
var PayloadLimitScanner_2 = require("./PayloadLimitScanner");
Object.defineProperty(exports, "PayloadLimitScanner", { enumerable: true, get: function () { return PayloadLimitScanner_2.PayloadLimitScanner; } });
var ProcessResilienceScanner_2 = require("./ProcessResilienceScanner");
Object.defineProperty(exports, "ProcessResilienceScanner", { enumerable: true, get: function () { return ProcessResilienceScanner_2.ProcessResilienceScanner; } });
/**
 * Default factory wiring every scanner and dependency together with
 * their production configuration. Tests bypass this factory and
 * construct RuntimeSecurityService directly with mocked/partial
 * dependencies instead.
 */
function createRuntimeSecurityService() {
    const policy = new RuntimeSecurityPolicy_1.RuntimeSecurityPolicy();
    return new RuntimeSecurityService_1.RuntimeSecurityService([
        new RateLimitScanner_1.RateLimitScanner(),
        new SecurityHeadersScanner_1.SecurityHeadersScanner(),
        new ErrorLeakageScanner_1.ErrorLeakageScanner(),
        new PayloadLimitScanner_1.PayloadLimitScanner(),
        new ProcessResilienceScanner_1.ProcessResilienceScanner(),
    ], policy, new RuntimeRiskScore_1.RuntimeRiskScore(policy), new RuntimeSecurityLogger_1.RuntimeSecurityLogger(), new RuntimeSecurityReport_1.RuntimeSecurityReportBuilder());
}
