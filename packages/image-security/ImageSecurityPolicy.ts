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

const THRESHOLDS: Record<ImagePolicyLevel, ImagePolicyThresholdsDto> = {
  [ImagePolicyLevel.LOW]: { cleanThreshold: 45, blockThreshold: 85 },
  [ImagePolicyLevel.MEDIUM]: { cleanThreshold: 30, blockThreshold: 70 },
  [ImagePolicyLevel.HIGH]: { cleanThreshold: 20, blockThreshold: 55 },
};

export class ImageSecurityPolicy implements IImageSecurityPolicy {
  public getThresholds(policy: ImagePolicyLevel): ImagePolicyThresholdsDto {
    return THRESHOLDS[policy] ?? THRESHOLDS[ImagePolicyLevel.MEDIUM];
  }
}
