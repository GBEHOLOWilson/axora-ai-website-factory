"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefaultLayerWeighting = void 0;
/**
 * LayerWeighting — single responsibility: how much each layer's normalized risk counts
 * toward the global score. This encodes a real security judgment: a problem caught at the
 * very first gate (Prompt Security — nothing downstream has run yet, so an unresolved
 * issue here means everything after it is built on an unsafe foundation) matters more to
 * the *overall* posture than the same risk value surviving in a later, narrower-scope layer.
 *
 * Weights are relative, not percentages — DominantContribution scoring (see VerdictEngine /
 * SecurityAssessmentService) already handles clamping to [0, 100].
 */
class DefaultLayerWeighting {
    static WEIGHTS = {
        // Earliest gate: everything downstream depends on it having worked correctly.
        PromptSecurity: 1.0,
        // Last line of defense against a hallucinating model; still pre-code.
        AIOutputValidation: 1.0,
        // Full-project static analysis — broad blast radius if something slips through.
        CodeSecurity: 1.1,
        // Supply-chain / build-time risk — serious, but scoped to the toolchain, not the app logic.
        BuildSecurity: 0.9,
        // Container-level hardening — important, but redundant with several earlier checks.
        ImageSecurity: 0.8,
        // Readiness, not danger — even after normalization this stays the lightest-weighted layer.
        DeploymentCompatibility: 0.6,
        // Post-deployment posture — real, but the site is already live and can be patched forward.
        RuntimeSecurity: 0.9,
    };
    weightFor(layer) {
        return DefaultLayerWeighting.WEIGHTS[layer];
    }
}
exports.DefaultLayerWeighting = DefaultLayerWeighting;
