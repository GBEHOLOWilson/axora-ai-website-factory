"use strict";
/**
 * ImageSecurityReport.ts
 *
 * Single responsibility: assemble the structured, human-presentable
 * report attached to every ImageSecurityResultDto, and derive
 * actionable recommendations from the violations found.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImageSecurityReport = void 0;
const ImageSecurityTypes_1 = require("./types/ImageSecurityTypes");
const RECOMMENDATIONS_BY_CATEGORY = {
    [ImageSecurityTypes_1.ImageViolationCategory.UNPINNED_BASE_IMAGE]: "Épinglez l'image de base à un tag de version précis (idéalement avec un digest) plutôt que \"latest\".",
    [ImageSecurityTypes_1.ImageViolationCategory.UNOFFICIAL_BASE_IMAGE]: "Utilisez une Docker Official Image ou un éditeur vérifié ; faites valider tout autre choix manuellement.",
    [ImageSecurityTypes_1.ImageViolationCategory.ROOT_USER]: "Déclarez un USER non-root avant CMD/ENTRYPOINT ; ne faites jamais tourner le conteneur en root.",
    [ImageSecurityTypes_1.ImageViolationCategory.MISSING_MULTISTAGE_BUILD]: "Passez à un build multi-stage pour ne pas embarquer les outils de build dans l'image finale.",
    [ImageSecurityTypes_1.ImageViolationCategory.MISSING_HEALTHCHECK]: "Ajoutez une instruction HEALTHCHECK pour permettre à l'orchestrateur de détecter un conteneur bloqué.",
    [ImageSecurityTypes_1.ImageViolationCategory.ADD_INSTEAD_OF_COPY]: "Préférez COPY à ADD pour les fichiers locaux ; réservez ADD (ou un RUN curl vérifié) aux cas réellement distants.",
    [ImageSecurityTypes_1.ImageViolationCategory.SECRET_IN_LAYER]: "Ne mettez jamais de secret dans un ARG/ENV/COPY ; utilisez les build secrets Docker ou un gestionnaire de secrets à l'exécution, et faites tourner la clé exposée.",
    [ImageSecurityTypes_1.ImageViolationCategory.UNNECESSARY_EXPOSED_PORT]: "Ne déclarez EXPOSE que pour les ports strictement nécessaires au service web.",
};
class ImageSecurityReport {
    generate(violations, riskScore, riskLevel, decision) {
        return {
            timestamp: new Date().toISOString(),
            riskScore,
            riskLevel,
            violations,
            decision,
            recommendations: this.buildRecommendations(violations),
        };
    }
    buildRecommendations(violations) {
        if (violations.length === 0)
            return [];
        const unique = new Set(violations.map((v) => RECOMMENDATIONS_BY_CATEGORY[v.category]));
        return Array.from(unique);
    }
}
exports.ImageSecurityReport = ImageSecurityReport;
