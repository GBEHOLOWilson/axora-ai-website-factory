# Couche 8 : Security Assessment Report

Dernière couche du Security Engine TECH ONE. Elle ne scanne rien elle-même : elle agrège
les sorties déjà produites par les Couches 1 à 7 (chacune conforme au Common Security
Contract) en un seul verdict et un seul rapport, présentables au jury et au coach.

```
Layer 1 → Layer 2 → Layer 3 → Layer 4 → Layer 5 → Layer 6 → Layer 7
   ↓         ↓         ↓         ↓         ↓         ↓         ↓
   └─────────┴─────────┴─────────┴─────────┴─────────┴─────────┘
                              ↓
              Security Assessment Report (Couche 8)
                              ↓
                    Verdict + rapport Markdown
```

## 1. Ce que ce module fait

- Normalise les 7 scores upstream sur une seule échelle : **le risque** (0-100, plus haut
  = plus dangereux), quel que soit le sens d'origine.
- Pondère chaque couche selon son importance relative dans la posture de sécurité globale.
- Calcule un score de risque global selon la même philosophie que chaque scanner
  individuel des Couches 1-3 : **la contribution la plus sévère domine, les autres
  n'ajoutent qu'une part pondérée (0,15×)** — appliquée ici récursivement, une couche
  au-dessus.
- Décide d'un verdict final : `GO` / `GO_WITH_WARNINGS` / `NO_GO`.
- Construit une chronologie lisible : quelle couche a trouvé quoi, qu'est-ce qui a été
  corrigé automatiquement, qu'est-ce qui reste.
- Rend un rapport Markdown prêt pour l'annexe du pitch.

## 2. La nuance centrale : la polarité inversée de la Couche 6

Les Couches 1-5 et 7 renvoient un **riskScore** (plus haut = plus dangereux). La Couche 6
(Deployment Compatibility) renvoie un **readinessScore** (plus haut = mieux préparé). Un
projet à 96 % de préparation Wayhost est une **bonne nouvelle**, pas un risque proche du
maximum.

`ScoreNormalizer` est le **seul** endroit du module autorisé à connaître cette distinction :

```
normalizedRisk = scoreKind === "READINESS" ? (100 - score) : score
```

Tout le reste du pipeline (`LayerWeighting`, `VerdictEngine`, le renderer) ne manipule
plus que du risque normalisé — aucun module en aval ne sait qu'une couche avait une
polarité différente à l'origine. C'est vérifié explicitement par le test d'intégration
`96% Wayhost readiness contributes only ~4 risk points, not 96`.

## 3. Architecture

```
security-assessment-report/
├── SecurityAssessmentService.ts    ← orchestrateur/agrégateur
├── ScoreNormalizer.ts               ← inverse le readinessScore de la Couche 6 en risque
├── LayerWeighting.ts                ← poids relatif de chaque couche dans le score global
├── VerdictEngine.ts                 ← calcule GO / GO_WITH_WARNINGS / NO_GO
├── AssessmentTimelineBuilder.ts     ← construit la chronologie lisible par couche
├── AssessmentReportRenderer.ts      ← rendu Markdown du rapport final
├── AssessmentLogger.ts
├── interfaces/                      ← contrats DI (ILayerWeighting, IAssessmentReportRenderer, IAssessmentLogger)
├── types/                            ← types partagés (UpstreamLayerResult, Verdict, etc.)
├── tests/
└── index.ts                          ← factory createSecurityAssessmentService()
```

Chaque classe a une seule responsabilité et ne reçoit ses collaborateurs que par
injection de dépendances (constructeur) — aucune classe n'instancie ses propres
dépendances, donc tout est mockable en test (voir `ScoreNormalizer.test.ts`, qui injecte
une `ILayerWeighting` factice pour isoler la logique d'inversion de toute pondération).

## 4. Le score de risque global : même philosophie qu'aux Couches 1-3, une couche au-dessus

`SecurityAssessmentService.computeGlobalRiskScore` trie les 7 `weightedRisk` normalisés,
prend le plus élevé comme **socle**, puis ajoute la contribution des 6 autres à 15 % de
leur poids chacun, clampé à [0, 100]. Concrètement : un `BLOCKED` critique en
`BuildSecurity` n'est jamais dilué par six couches par ailleurs propres — c'est le même
principe anti-dilution qui protège le score de risque au sein d'une seule couche
(Prompt Security, Code Security…), appliqué ici entre les couches elles-mêmes.

## 5. Le verdict : volontairement simple à défendre à l'oral

| Verdict | Condition |
|---|---|
| `NO_GO` | Au moins une couche `BLOCKED` (ou un `RETRY` non résolu, traité comme bloquant : le pipeline amont n'a jamais conclu) |
| `GO_WITH_WARNINGS` | Aucune couche bloquante, mais au moins une violation trouvée qui n'a **pas** été corrigée automatiquement |
| `GO` | Aucune couche bloquante, et toute violation trouvée a été corrigée automatiquement (ou il n'y en avait aucune) |

Un score de risque élevé ne déclenche jamais `NO_GO` à lui seul — le verdict doit toujours
être traçable à une couche précise, sinon il est indéfendable devant le jury ("pourquoi
NO_GO ?" doit avoir une réponse en une phrase, pas "le score était haut").

## 6. Diagramme de séquence

```mermaid
sequenceDiagram
    participant L1..7 as Couches 1-7
    participant Svc as SecurityAssessmentService
    participant Norm as ScoreNormalizer
    participant Weight as LayerWeighting
    participant Verdict as VerdictEngine
    participant Timeline as AssessmentTimelineBuilder
    participant Render as AssessmentReportRenderer

    L1..7->>Svc: 7× UpstreamLayerResult
    Svc->>Norm: normalizeAll(results)
    Norm->>Weight: weightFor(layer) ×7
    Norm-->>Svc: NormalizedLayerResult[]
    Svc->>Svc: computeGlobalRiskScore (dominant + 0.15× secondaires)
    Svc->>Verdict: decide(normalized, rawResults)
    Verdict-->>Svc: { verdict, blockingLayers }
    Svc->>Timeline: build(rawResults)
    Timeline-->>Svc: TimelineEntry[]
    Svc->>Render: renderMarkdown(report)
    Render-->>Svc: string
    Svc-->>L1..7: SecurityAssessmentResult
```

## 7. Diagramme de flux

```mermaid
flowchart TD
    A[7 rapports upstream] --> B[Normalisation<br/>inversion readiness → risk]
    B --> C[Pondération par couche]
    C --> D[Score de risque global<br/>dominant + 0.15× secondaires]
    D --> E{Une couche BLOCKED<br/>ou RETRY non résolu ?}
    E -->|oui| F[NO_GO]
    E -->|non| G{Violation restante<br/>non corrigée ?}
    G -->|oui| H[GO_WITH_WARNINGS]
    G -->|non| I[GO]
    F --> J[Rapport + chronologie]
    H --> J
    I --> J
```

## 8. Ce qui est honnête à dire au jury

- Ce module **ne vérifie pas lui-même** la véracité des scores upstream — il fait
  confiance au contrat commun déjà validé par chacune des 7 couches. S'il reçoit un
  `UpstreamLayerResult` mal formé (par ex. `scoreKind` erroné), c'est TypeScript strict
  qui l'empêche à la compilation, pas une validation runtime — un choix assumé pour un
  agrégateur interne, pas une frontière de confiance publique.
- Les poids de `LayerWeighting` (`DefaultLayerWeighting`) sont un jugement d'ingénierie
  documenté et commenté, pas une mesure empirique — assumé et explicable en une phrase
  par couche si le jury demande "pourquoi ce poids-là ?".
- `@types/node` n'a pas pu être installé (sandbox sans accès réseau, comme documenté aux
  Couches 2-7) : `node:test` et `node:assert/strict` sont déclarés par une petite
  déclaration ambiante locale (`tests/ambient.d.ts`) couvrant strictement les API
  utilisées ici — pas un `any` général, une déclaration typée minimale.
- **20/20 tests réellement exécutés** via `npx tsx --test tests/*.test.ts` (test-runner
  natif de Node), compilation `tsc --strict --noEmit` propre dès le premier essai pour ce
  module. Zéro dépendance externe, comme pour les Couches 2-7.

## 9. Exécuter soi-même

```bash
npx tsc --strict --noEmit -p tsconfig.json   # compilation stricte
npx tsx --test tests/*.test.ts                # 20 tests, exécution réelle
```
