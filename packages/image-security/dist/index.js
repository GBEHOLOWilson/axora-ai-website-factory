"use strict";
/**
 * index.ts
 *
 * Public entry point of the image-security module.
 *
 * Downstream code (the Deployment Compatibility Engine orchestrator)
 * should only ever import from this file.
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
exports.ImageSecurityService = exports.ImageSecurityReport = exports.ImageSecurityLogger = exports.ImageSecurityPolicy = exports.ExposedPortScanner = exports.LayerSecretScanner = exports.BaseImageScanner = exports.DockerfileLintScanner = void 0;
exports.createImageSecurityService = createImageSecurityService;
__exportStar(require("./types/ImageSecurityTypes"), exports);
__exportStar(require("./interfaces"), exports);
var DockerfileLintScanner_1 = require("./DockerfileLintScanner");
Object.defineProperty(exports, "DockerfileLintScanner", { enumerable: true, get: function () { return DockerfileLintScanner_1.DockerfileLintScanner; } });
var BaseImageScanner_1 = require("./BaseImageScanner");
Object.defineProperty(exports, "BaseImageScanner", { enumerable: true, get: function () { return BaseImageScanner_1.BaseImageScanner; } });
var LayerSecretScanner_1 = require("./LayerSecretScanner");
Object.defineProperty(exports, "LayerSecretScanner", { enumerable: true, get: function () { return LayerSecretScanner_1.LayerSecretScanner; } });
var ExposedPortScanner_1 = require("./ExposedPortScanner");
Object.defineProperty(exports, "ExposedPortScanner", { enumerable: true, get: function () { return ExposedPortScanner_1.ExposedPortScanner; } });
var ImageSecurityPolicy_1 = require("./ImageSecurityPolicy");
Object.defineProperty(exports, "ImageSecurityPolicy", { enumerable: true, get: function () { return ImageSecurityPolicy_1.ImageSecurityPolicy; } });
var ImageSecurityLogger_1 = require("./ImageSecurityLogger");
Object.defineProperty(exports, "ImageSecurityLogger", { enumerable: true, get: function () { return ImageSecurityLogger_1.ImageSecurityLogger; } });
var ImageSecurityReport_1 = require("./ImageSecurityReport");
Object.defineProperty(exports, "ImageSecurityReport", { enumerable: true, get: function () { return ImageSecurityReport_1.ImageSecurityReport; } });
var ImageSecurityService_1 = require("./ImageSecurityService");
Object.defineProperty(exports, "ImageSecurityService", { enumerable: true, get: function () { return ImageSecurityService_1.ImageSecurityService; } });
const BaseImageScanner_2 = require("./BaseImageScanner");
const DockerfileLintScanner_2 = require("./DockerfileLintScanner");
const ExposedPortScanner_2 = require("./ExposedPortScanner");
const ImageSecurityLogger_2 = require("./ImageSecurityLogger");
const ImageSecurityPolicy_2 = require("./ImageSecurityPolicy");
const ImageSecurityReport_2 = require("./ImageSecurityReport");
const ImageSecurityService_2 = require("./ImageSecurityService");
const LayerSecretScanner_2 = require("./LayerSecretScanner");
/**
 * Factory that wires the default production implementation together.
 * Composition root for the module — no DI framework needed.
 */
function createImageSecurityService() {
    return new ImageSecurityService_2.ImageSecurityService(new DockerfileLintScanner_2.DockerfileLintScanner(), new BaseImageScanner_2.BaseImageScanner(), new LayerSecretScanner_2.LayerSecretScanner(), new ExposedPortScanner_2.ExposedPortScanner(), new ImageSecurityPolicy_2.ImageSecurityPolicy(), new ImageSecurityLogger_2.ImageSecurityLogger(), new ImageSecurityReport_2.ImageSecurityReport());
}
