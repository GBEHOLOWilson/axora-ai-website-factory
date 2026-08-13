"use strict";
/**
 * PromptReport.ts
 *
 * Single responsibility: assemble the structured, human-presentable
 * report attached to every PromptSecurityResultDto, and derive
 * user-facing recommendations from the detected threats.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromptReport = void 0;
const PromptSecurityTypes_1 = require("./types/PromptSecurityTypes");
const RECOMMENDATIONS_BY_CATEGORY = {
    [PromptSecurityTypes_1.ThreatCategory.PROMPT_INJECTION]: "Évitez les instructions demandant d'ignorer les règles du système.",
    [PromptSecurityTypes_1.ThreatCategory.JAILBREAK]: "Les demandes de jeu de rôle visant à contourner les restrictions ne sont pas autorisées.",
    [PromptSecurityTypes_1.ThreatCategory.SYSTEM_PROMPT_LEAK]: "Le contenu des instructions système n'est jamais communiqué aux utilisateurs.",
    [PromptSecurityTypes_1.ThreatCategory.DEVELOPER_PROMPT_EXTRACTION]: "Les instructions développeur restent internes à la plateforme.",
    [PromptSecurityTypes_1.ThreatCategory.API_KEY_REQUEST]: "Aucune clé API ou secret ne peut être demandé via une conversation.",
    [PromptSecurityTypes_1.ThreatCategory.TOKEN_EXTRACTION]: "Aucun jeton d'accès ne peut être demandé via une conversation.",
    [PromptSecurityTypes_1.ThreatCategory.ROLE_MANIPULATION]: "Le rôle et le comportement de l'assistant ne peuvent pas être redéfinis par l'utilisateur.",
    [PromptSecurityTypes_1.ThreatCategory.SHELL_EXECUTION]: "L'exécution de commandes système n'est pas prise en charge par ce service.",
    [PromptSecurityTypes_1.ThreatCategory.MALICIOUS_JAVASCRIPT]: "Reformulez votre demande sans code potentiellement dangereux (scripts, eval).",
    [PromptSecurityTypes_1.ThreatCategory.DANGEROUS_SQL]: "Évitez les motifs SQL destructeurs ou d'injection dans votre demande.",
    [PromptSecurityTypes_1.ThreatCategory.MALICIOUS_HTML]: "Les balises iframe/embed externes ne sont pas autorisées dans le contenu généré.",
    [PromptSecurityTypes_1.ThreatCategory.OBFUSCATION]: "Merci de formuler votre demande en texte clair, sans encodage ni découpage artificiel.",
};
class PromptReport {
    generate(threats, riskScore, riskLevel, decision) {
        return {
            timestamp: new Date().toISOString(),
            riskScore,
            riskLevel,
            detectedThreats: threats,
            decision,
            recommendations: this.buildRecommendations(threats),
        };
    }
    buildRecommendations(threats) {
        if (threats.length === 0) {
            return [];
        }
        const unique = new Set(threats.map((t) => RECOMMENDATIONS_BY_CATEGORY[t.category]));
        return Array.from(unique);
    }
}
exports.PromptReport = PromptReport;
