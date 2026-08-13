/**
 * PromptCleaner.ts
 *
 * Single responsibility: given a prompt and the threats found in it,
 * strip out dangerous fragments while preserving legitimate user
 * intent. If a threat is marked `cleanable: false`, the cleaner
 * refuses to sanitise it — that signals the caller must BLOCK.
 */
import { IPromptCleaner } from "./interfaces";
import { DetectedThreatDto } from "./types/PromptSecurityTypes";
export declare class PromptCleaner implements IPromptCleaner {
    clean(prompt: string, threats: DetectedThreatDto[]): {
        cleanPrompt: string;
        stillDangerous: boolean;
    };
}
