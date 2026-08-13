/**
 * ImageSecurityPolicy.ts
 *
 * Single responsibility: translate an ImagePolicyLevel (LOW/MEDIUM/HIGH)
 * into concrete numeric thresholds. Mirrors the policy pattern used in
 * Layers 1-4 so a project's declared sensitivity behaves predictably
 * across every layer of the Security Engine.
 */
import { IImageSecurityPolicy } from "./interfaces";
import { ImagePolicyLevel, ImagePolicyThresholdsDto } from "./types/ImageSecurityTypes";
export declare class ImageSecurityPolicy implements IImageSecurityPolicy {
    getThresholds(policy: ImagePolicyLevel): ImagePolicyThresholdsDto;
}
