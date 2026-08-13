"use strict";
/**
 * ImageSecurityTypes.ts
 *
 * Shared enums, DTOs and value objects for the Image Security module.
 * Single responsibility: type definitions only.
 *
 * Scope note (documented here so it travels with the types): this
 * layer performs STATIC analysis of the Dockerfile only. It does not
 * scan a built image's OS layers/packages the way a real Trivy run
 * would — that requires a Docker daemon and network access, neither
 * of which is available in this hackathon sandbox. This is a
 * deliberate scope choice, not an oversight; see README "Scope".
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImagePolicyLevel = exports.ImageViolationCategory = exports.RiskLevel = exports.ImageSecurityStatus = void 0;
/** Final decision returned by the Image Security pipeline. No RETRY:
 *  there is no LLM left to ask for a new generation at this stage. */
var ImageSecurityStatus;
(function (ImageSecurityStatus) {
    ImageSecurityStatus["PASS"] = "PASS";
    ImageSecurityStatus["CLEANED"] = "CLEANED";
    ImageSecurityStatus["BLOCKED"] = "BLOCKED";
})(ImageSecurityStatus || (exports.ImageSecurityStatus = ImageSecurityStatus = {}));
/** Human-readable risk bands derived from the numeric risk score. */
var RiskLevel;
(function (RiskLevel) {
    RiskLevel["SAFE"] = "SAFE";
    RiskLevel["LOW"] = "LOW";
    RiskLevel["MEDIUM"] = "MEDIUM";
    RiskLevel["HIGH"] = "HIGH";
    RiskLevel["CRITICAL"] = "CRITICAL";
})(RiskLevel || (exports.RiskLevel = RiskLevel = {}));
/** Violation taxonomy detected in a Dockerfile. */
var ImageViolationCategory;
(function (ImageViolationCategory) {
    ImageViolationCategory["UNPINNED_BASE_IMAGE"] = "UNPINNED_BASE_IMAGE";
    ImageViolationCategory["UNOFFICIAL_BASE_IMAGE"] = "UNOFFICIAL_BASE_IMAGE";
    ImageViolationCategory["ROOT_USER"] = "ROOT_USER";
    ImageViolationCategory["MISSING_MULTISTAGE_BUILD"] = "MISSING_MULTISTAGE_BUILD";
    ImageViolationCategory["MISSING_HEALTHCHECK"] = "MISSING_HEALTHCHECK";
    ImageViolationCategory["ADD_INSTEAD_OF_COPY"] = "ADD_INSTEAD_OF_COPY";
    ImageViolationCategory["SECRET_IN_LAYER"] = "SECRET_IN_LAYER";
    ImageViolationCategory["UNNECESSARY_EXPOSED_PORT"] = "UNNECESSARY_EXPOSED_PORT";
})(ImageViolationCategory || (exports.ImageViolationCategory = ImageViolationCategory = {}));
/** Security policy level attached to a project (mirrors Layers 1-4). */
var ImagePolicyLevel;
(function (ImagePolicyLevel) {
    ImagePolicyLevel["LOW"] = "LOW";
    ImagePolicyLevel["MEDIUM"] = "MEDIUM";
    ImagePolicyLevel["HIGH"] = "HIGH";
})(ImagePolicyLevel || (exports.ImagePolicyLevel = ImagePolicyLevel = {}));
