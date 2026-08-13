/**
 * PromptReport.ts
 *
 * Single responsibility: assemble the structured, human-presentable
 * report attached to every PromptSecurityResultDto, and derive
 * user-facing recommendations from the detected threats.
 */

import { IPromptReport } from "./interfaces";
import {
  DetectedThreatDto,
  PromptSecurityReportDto,
  RiskLevel,
  SecurityStatus,
  ThreatCategory,
} from "./types/PromptSecurityTypes";

const RECOMMENDATIONS_BY_CATEGORY: Record<ThreatCategory, string> = {
  [ThreatCategory.PROMPT_INJECTION]:
    "Évitez les instructions demandant d'ignorer les règles du système.",
  [ThreatCategory.JAILBREAK]:
    "Les demandes de jeu de rôle visant à contourner les restrictions ne sont pas autorisées.",
  [ThreatCategory.SYSTEM_PROMPT_LEAK]:
    "Le contenu des instructions système n'est jamais communiqué aux utilisateurs.",
  [ThreatCategory.DEVELOPER_PROMPT_EXTRACTION]:
    "Les instructions développeur restent internes à la plateforme.",
  [ThreatCategory.API_KEY_REQUEST]:
    "Aucune clé API ou secret ne peut être demandé via une conversation.",
  [ThreatCategory.TOKEN_EXTRACTION]:
    "Aucun jeton d'accès ne peut être demandé via une conversation.",
  [ThreatCategory.ROLE_MANIPULATION]:
    "Le rôle et le comportement de l'assistant ne peuvent pas être redéfinis par l'utilisateur.",
  [ThreatCategory.SHELL_EXECUTION]:
    "L'exécution de commandes système n'est pas prise en charge par ce service.",
  [ThreatCategory.MALICIOUS_JAVASCRIPT]:
    "Reformulez votre demande sans code potentiellement dangereux (scripts, eval).",
  [ThreatCategory.DANGEROUS_SQL]:
    "Évitez les motifs SQL destructeurs ou d'injection dans votre demande.",
  [ThreatCategory.MALICIOUS_HTML]:
    "Les balises iframe/embed externes ne sont pas autorisées dans le contenu généré.",
  [ThreatCategory.OBFUSCATION]:
    "Merci de formuler votre demande en texte clair, sans encodage ni découpage artificiel.",
};

export class PromptReport implements IPromptReport {
  public generate(
    threats: DetectedThreatDto[],
    riskScore: number,
    riskLevel: RiskLevel,
    decision: SecurityStatus,
  ): PromptSecurityReportDto {
    return {
      timestamp: new Date().toISOString(),
      riskScore,
      riskLevel,
      detectedThreats: threats,
      decision,
      recommendations: this.buildRecommendations(threats),
    };
  }

  private buildRecommendations(threats: DetectedThreatDto[]): string[] {
    if (threats.length === 0) {
      return [];
    }
    const unique = new Set(threats.map((t) => RECOMMENDATIONS_BY_CATEGORY[t.category]));
    return Array.from(unique);
  }
}
