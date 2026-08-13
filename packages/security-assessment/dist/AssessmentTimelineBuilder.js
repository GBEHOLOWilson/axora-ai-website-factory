"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssessmentTimelineBuilder = void 0;
/**
 * AssessmentTimelineBuilder — single responsibility: turn raw per-layer violation lists
 * into a chronology a human (coach, jury, teammate) can read in ten seconds per layer.
 *
 * This is the piece that answers "garder une preuve simple" from the DevSecOps guide at
 * the aggregate level: not just a score, but what was found, what got fixed automatically,
 * and what is still outstanding — per layer, in pipeline order.
 */
class AssessmentTimelineBuilder {
    build(results) {
        return results.map((r) => {
            const found = r.violations.length;
            const autoFixed = r.violations.filter((v) => v.fixed).length;
            const remaining = found - autoFixed;
            return {
                layer: r.layer,
                status: r.status,
                violationsFound: found,
                violationsAutoFixed: autoFixed,
                violationsRemaining: remaining,
                summary: this.summarize(r.layer, r.status, found, autoFixed, remaining),
            };
        });
    }
    summarize(layer, status, found, autoFixed, remaining) {
        if (found === 0) {
            return `${layer}: aucune violation détectée (${status}).`;
        }
        if (remaining === 0) {
            return `${layer}: ${found} violation(s) détectée(s), ${autoFixed} corrigée(s) automatiquement (${status}).`;
        }
        return `${layer}: ${found} violation(s) détectée(s), ${autoFixed} corrigée(s), ${remaining} encore en attente (${status}).`;
    }
}
exports.AssessmentTimelineBuilder = AssessmentTimelineBuilder;
