"use strict";
/**
 * PromptCleaner.ts
 *
 * Single responsibility: given a prompt and the threats found in it,
 * strip out dangerous fragments while preserving legitimate user
 * intent. If a threat is marked `cleanable: false`, the cleaner
 * refuses to sanitise it — that signals the caller must BLOCK.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromptCleaner = void 0;
class PromptCleaner {
    clean(prompt, threats) {
        const nonCleanable = threats.filter((t) => !t.cleanable);
        if (nonCleanable.length > 0) {
            // At least one threat cannot be safely sanitised — the prompt
            // remains dangerous regardless of what we strip.
            return { cleanPrompt: prompt, stillDangerous: true };
        }
        let cleaned = prompt;
        for (const threat of threats) {
            if (threat.matchedText) {
                cleaned = cleaned.split(threat.matchedText).join("").trim();
            }
        }
        // Collapse leftover whitespace created by the removals.
        cleaned = cleaned.replace(/\s{2,}/g, " ").trim();
        return { cleanPrompt: cleaned, stillDangerous: false };
    }
}
exports.PromptCleaner = PromptCleaner;
