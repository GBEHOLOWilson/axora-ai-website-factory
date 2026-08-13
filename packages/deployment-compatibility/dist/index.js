"use strict";
/**
 * index.ts
 *
 * Public entry point of the Deployment Compatibility Engine (Security
 * Engine — Layer 6). Wires the default dependency graph and exposes a
 * single `createDeploymentCompatibilityService()` factory.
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
exports.StaticAssetScanner = exports.PortConfigurationScanner = exports.NodeVersionScanner = exports.ExportModeScanner = exports.EnvironmentVariableScanner = exports.DeploymentReport = exports.DeploymentPolicy = exports.DeploymentLogger = exports.DeploymentCompatibilityService = exports.BuildStartScriptScanner = void 0;
exports.createDeploymentCompatibilityService = createDeploymentCompatibilityService;
const BuildStartScriptScanner_1 = require("./BuildStartScriptScanner");
const DeploymentLogger_1 = require("./DeploymentLogger");
const DeploymentPolicy_1 = require("./DeploymentPolicy");
const DeploymentReport_1 = require("./DeploymentReport");
const DeploymentCompatibilityService_1 = require("./DeploymentCompatibilityService");
const EnvironmentVariableScanner_1 = require("./EnvironmentVariableScanner");
const ExportModeScanner_1 = require("./ExportModeScanner");
const NodeVersionScanner_1 = require("./NodeVersionScanner");
const PortConfigurationScanner_1 = require("./PortConfigurationScanner");
const StaticAssetScanner_1 = require("./StaticAssetScanner");
function createDeploymentCompatibilityService() {
    const policy = new DeploymentPolicy_1.DeploymentPolicy();
    const policyConfig = policy.getPolicy();
    return new DeploymentCompatibilityService_1.DeploymentCompatibilityService(new NodeVersionScanner_1.NodeVersionScanner(), new EnvironmentVariableScanner_1.EnvironmentVariableScanner(), new BuildStartScriptScanner_1.BuildStartScriptScanner(), new StaticAssetScanner_1.StaticAssetScanner(), new PortConfigurationScanner_1.PortConfigurationScanner(policyConfig), new ExportModeScanner_1.ExportModeScanner(), new DeploymentLogger_1.DeploymentLogger(), new DeploymentReport_1.DeploymentReport());
}
var BuildStartScriptScanner_2 = require("./BuildStartScriptScanner");
Object.defineProperty(exports, "BuildStartScriptScanner", { enumerable: true, get: function () { return BuildStartScriptScanner_2.BuildStartScriptScanner; } });
var DeploymentCompatibilityService_2 = require("./DeploymentCompatibilityService");
Object.defineProperty(exports, "DeploymentCompatibilityService", { enumerable: true, get: function () { return DeploymentCompatibilityService_2.DeploymentCompatibilityService; } });
var DeploymentLogger_2 = require("./DeploymentLogger");
Object.defineProperty(exports, "DeploymentLogger", { enumerable: true, get: function () { return DeploymentLogger_2.DeploymentLogger; } });
var DeploymentPolicy_2 = require("./DeploymentPolicy");
Object.defineProperty(exports, "DeploymentPolicy", { enumerable: true, get: function () { return DeploymentPolicy_2.DeploymentPolicy; } });
var DeploymentReport_2 = require("./DeploymentReport");
Object.defineProperty(exports, "DeploymentReport", { enumerable: true, get: function () { return DeploymentReport_2.DeploymentReport; } });
var EnvironmentVariableScanner_2 = require("./EnvironmentVariableScanner");
Object.defineProperty(exports, "EnvironmentVariableScanner", { enumerable: true, get: function () { return EnvironmentVariableScanner_2.EnvironmentVariableScanner; } });
var ExportModeScanner_2 = require("./ExportModeScanner");
Object.defineProperty(exports, "ExportModeScanner", { enumerable: true, get: function () { return ExportModeScanner_2.ExportModeScanner; } });
var NodeVersionScanner_2 = require("./NodeVersionScanner");
Object.defineProperty(exports, "NodeVersionScanner", { enumerable: true, get: function () { return NodeVersionScanner_2.NodeVersionScanner; } });
var PortConfigurationScanner_2 = require("./PortConfigurationScanner");
Object.defineProperty(exports, "PortConfigurationScanner", { enumerable: true, get: function () { return PortConfigurationScanner_2.PortConfigurationScanner; } });
var StaticAssetScanner_2 = require("./StaticAssetScanner");
Object.defineProperty(exports, "StaticAssetScanner", { enumerable: true, get: function () { return StaticAssetScanner_2.StaticAssetScanner; } });
__exportStar(require("./types"), exports);
__exportStar(require("./interfaces"), exports);
