/**
 * ImageSecurityReport.ts
 *
 * Single responsibility: assemble the structured, human-presentable
 * report attached to every ImageSecurityResultDto, and derive
 * actionable recommendations from the violations found.
 */

import { IImageSecurityReport } from "./interfaces";
import {
  ImageSecurityReportDto,
  ImageSecurityStatus,
  ImageViolationCategory,
  ImageViolationDto,
  RiskLevel,
} from "./types/ImageSecurityTypes";

const RECOMMENDATIONS_BY_CATEGORY: Record<ImageViolationCategory, string> = {
  [ImageViolationCategory.UNPINNED_BASE_IMAGE]:
    "Épinglez l'image de base à un tag de version précis (idéalement avec un digest) plutôt que \"latest\".",
  [ImageViolationCategory.UNOFFICIAL_BASE_IMAGE]:
    "Utilisez une Docker Official Image ou un éditeur vérifié ; faites valider tout autre choix manuellement.",
  [ImageViolationCategory.ROOT_USER]:
    "Déclarez un USER non-root avant CMD/ENTRYPOINT ; ne faites jamais tourner le conteneur en root.",
  [ImageViolationCategory.MISSING_MULTISTAGE_BUILD]:
    "Passez à un build multi-stage pour ne pas embarquer les outils de build dans l'image finale.",
  [ImageViolationCategory.MISSING_HEALTHCHECK]:
    "Ajoutez une instruction HEALTHCHECK pour permettre à l'orchestrateur de détecter un conteneur bloqué.",
  [ImageViolationCategory.ADD_INSTEAD_OF_COPY]:
    "Préférez COPY à ADD pour les fichiers locaux ; réservez ADD (ou un RUN curl vérifié) aux cas réellement distants.",
  [ImageViolationCategory.SECRET_IN_LAYER]:
    "Ne mettez jamais de secret dans un ARG/ENV/COPY ; utilisez les build secrets Docker ou un gestionnaire de secrets à l'exécution, et faites tourner la clé exposée.",
  [ImageViolationCategory.UNNECESSARY_EXPOSED_PORT]:
    "Ne déclarez EXPOSE que pour les ports strictement nécessaires au service web.",
};

export class ImageSecurityReport implements IImageSecurityReport {
  public generate(
    violations: ImageViolationDto[],
    riskScore: number,
    riskLevel: RiskLevel,
    decision: ImageSecurityStatus,
  ): ImageSecurityReportDto {
    return {
      timestamp: new Date().toISOString(),
      riskScore,
      riskLevel,
      violations,
      decision,
      recommendations: this.buildRecommendations(violations),
    };
  }

  private buildRecommendations(violations: ImageViolationDto[]): string[] {
    if (violations.length === 0) return [];
    const unique = new Set(violations.map((v) => RECOMMENDATIONS_BY_CATEGORY[v.category]));
    return Array.from(unique);
  }
}
