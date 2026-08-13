# Couche 9 : Infrastructure & DAST Assurance

Cette couche ferme trois trous laissés ouverts par les Couches 1-8 :

1. **Aucun DAST réel.** Les Couches 1-8 sécurisent le code et le build du site généré,
   mais rien ne teste le site **une fois réellement en ligne**. C'est le rôle de
   `DastProbe`.
2. **Le pipeline CI/CD promis dans la Fiche J1 n'est pas le même artefact que les
   Couches 1-8.** La fiche annonce un pipeline GitLab CI/CD (SAST/SCA/SonarQube/DAST à
   chaque Merge Request) sur **votre propre dépôt**. Les Couches 1-8 sont une bibliothèque
   TypeScript qui tourne **dans** la plateforme au moment de la génération — ce n'est pas
   la même chose. `CiCdPipelineVerifier` vérifie que ce fichier existe vraiment, et le
   génère s'il manque.
3. **Rien ne sécurise l'infrastructure Wayhost elle-même.** Les Couches 1-8 protègent
   l'application générée, pas le VPS qui l'héberge. `FirewallPolicyScanner`,
   `SshKeyHygieneScanner`, `DomainSecurityScanner` et `BackupReadinessScanner` implémentent
   directement la checklist du guide panel Wayhost fourni par ITNET (pare-feu par défaut
   refusé, hygiène des clés SSH, DNSSEC/verrou de transfert/SPF-DKIM-DMARC, sauvegarde
   vérifiée avant opération destructive).

## 1. Architecture

```
infrastructure-assurance/
├── InfrastructureAssuranceService.ts   ← orchestrateur
├── DastProbe.ts                         ← sonde HTTP dynamique réelle contre le site déployé
├── CiCdPipelineVerifier.ts              ← vérifie/scaffold le pipeline CI/CD réel
├── FirewallPolicyScanner.ts             ← règles pare-feu vs guide Wayhost
├── SshKeyHygieneScanner.ts              ← hygiène des clés SSH
├── DomainSecurityScanner.ts             ← DNSSEC, verrou de transfert, SPF/DKIM/DMARC
├── BackupReadinessScanner.ts            ← sauvegarde vérifiée avant opération destructive
├── InfrastructureAssurancePolicy.ts
├── InfrastructureAssuranceLogger.ts
├── InfrastructureAssuranceReport.ts
├── interfaces/
├── types/
├── tests/
└── index.ts
```

Même contrat commun que les Couches 1-8 : `status` (PASS/CLEANED/BLOCKED) / `riskScore` /
`violations` / `recommendations` / `executionTime` / `securityReport` — cette couche est
directement injectable dans l'agrégateur de la Couche 8 (`SecurityAssessmentService`) en
ajoutant `"InfrastructureAssurance"` à son union `LayerName`.

## 2. Ce que `DastProbe` teste réellement

Ce n'est pas une simulation : `DastProbe` fait de vraies requêtes HTTP via
`IHttpProbeClient` (implémentation par défaut : `FetchHttpProbeClient`, basée sur `fetch`
natif de Node 18+) contre l'URL renvoyée par la Couche 6 (Deployment Compatibility) une
fois le site en ligne :

- chemins sensibles (`/.env`, `/.git/config`, `/wp-admin`...) qui ne devraient jamais
  répondre 200 ;
- en-têtes de sécurité **réellement servis** (pas seulement configurés en Couche 7 — un
  reverse proxy peut les retirer, un mauvais environnement peut être déployé) ;
- redirection HTTP → HTTPS effective ;
- fuite de stack trace sur une page d'erreur.

Les tests injectent un `IHttpProbeClient` factice (voir `tests/DastProbe.test.ts`) : zéro
appel réseau réel dans ce sandbox, mais le code de `FetchHttpProbeClient` est du vrai code
de production, prêt à tourner contre une URL Wayhost réelle.

## 3. Pourquoi `CiCdPipelineVerifier` peut réparer, mais les scanners infra ne le font jamais

Un fichier `.gitlab-ci.yml` manquant peut être généré sans risque : il n'y avait rien
avant, donc rien ne peut casser. À l'inverse, les scanners pare-feu/SSH/DNS/sauvegarde
**ne modifient jamais rien eux-mêmes** — le guide Wayhost lui-même recommande de garder
un accès console avant de toucher aux règles réseau SSH ; automatiser une correction de
pare-feu sans revue humaine est exactement le genre d'action qui peut couper l'accès à
son propre serveur. Ces scanners **détectent et recommandent**, point.

## 4. Décisions

| Statut | Condition |
|---|---|
| `BLOCKED` | Toute violation `CRITICAL`, ou `HIGH` non auto-corrigible |
| `CLEANED` | Violations `MEDIUM`/`LOW`, ou `HIGH`/`CRITICAL` réellement corrigées (ex. scaffold CI/CD généré) |
| `PASS` | Aucune violation |

Même philosophie de score que toutes les couches précédentes : la sévérité dominante
fixe le socle, les autres n'ajoutent que 15 % de leur contribution chacune.

## 5. Ce qui est honnête à dire au jury

- `DastProbe` est un **DAST minimal et réel**, pas un remplacement d'OWASP ZAP — il ne
  fait ni crawl, ni fuzzing, ni détection d'injections dynamiques. C'est volontaire pour
  un hackathon : l'interface `IHttpProbeClient` est conçue pour qu'un vrai client ZAP/
  Nuclei soit branché plus tard sans changer l'orchestrateur, exactement comme la
  Dependency Guard (Couche 2) et le `IVulnerabilityDatabase` (Couche 4).
- `CiCdPipelineVerifier` **prouve qu'un artefact existe**, pas que les outils qu'il
  déclare tournent réellement — le scaffold généré contient des `TODO` explicites, pas de
  faux résultats de scan.
- Les scanners infra (pare-feu/SSH/DNS/sauvegarde) lisent une configuration qui, dans une
  vraie intégration, viendrait de l'API Wayhost — ici elle est injectée en entrée
  (`WayhostInfrastructureConfig`) car ce sandbox n'a pas d'accès réseau pour interroger un
  vrai compte Wayhost. L'interface est conçue pour qu'un vrai appel API remplace cette
  entrée sans changer les scanners.
- **33/33 tests réellement exécutés** (`npx tsx --test tests/*.test.ts`), compilation
  `tsc --strict --noEmit` propre dès le premier essai. Zéro dépendance externe, même
  choix qu'aux Couches 1-8 (déclarations ambiantes locales pour `node:test`/
  `node:assert/strict`, `@types/node` indisponible sans accès réseau).

## 6. Exécuter soi-même

```bash
npx tsc --strict --noEmit -p tsconfig.json   # compilation stricte
npx tsx --test tests/*.test.ts                # 33 tests, exécution réelle
```
