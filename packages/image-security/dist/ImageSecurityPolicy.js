"use strict";
/**
 * ImageSecurityPolicy.ts
 *
 * Single responsibility: translate an ImagePolicyLevel (LOW/MEDIUM/HIGH)
 * into concrete numeric thresholds. Mirrors the policy pattern used in
 * Layers 1-4 so a project's declared sensitivity behaves predictably
 * across every layer of the Security Engine.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImageSecurityPolicy = void 0;
const ImageSecurityTypes_1 = require("./types/ImageSecurityTypes");
const THRESHOLDS = {
    [ImageSecurityTypes_1.ImagePolicyLevel.LOW]: { cleanThreshold: 45, blockThreshold: 85 },
    [ImageSecurityTypes_1.ImagePolicyLevel.MEDIUM]: { cleanThreshold: 30, blockThreshold: 70 },
    [ImageSecurityTypes_1.ImagePolicyLevel.HIGH]: { cleanThreshold: 20, blockThreshold: 55 },
};
class ImageSecurityPolicy {
    getThresholds(policy) {
        return THRESHOLDS[policy] ?? THRESHOLDS[ImageSecurityTypes_1.ImagePolicyLevel.MEDIUM];
    }
}
exports.ImageSecurityPolicy = ImageSecurityPolicy;
