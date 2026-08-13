"use strict";
/**
 * Shared types for the Build Security layer (Layer 4 of the TECH ONE Security Engine).
 *
 * Contract note: unlike Layer 1 (Prompt Security), there is no LLM to loop back to at this
 * stage, so RETRY does not exist here. Only PASS / CLEANED / BLOCKED are valid outcomes,
 * consistent with Layer 3 (Code Security).
 */
Object.defineProperty(exports, "__esModule", { value: true });
