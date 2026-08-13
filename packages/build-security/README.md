# Couche 4 — Build Security

Quatrième couche du Security Engine TECH ONE. Audite la **chaîne d'outils de build**
(npm/bundler) plutôt que le code source lui-même — une catégorie de risque distincte de la
Couche 3 (Code Security).

```
Code Security (code source audité)
   ↓
Build Security  ← cette couche
   ↓
Image Security (Docker/Trivy)
```

> « En installant les dépendances et en lançant `npm run build`, est-ce qu'on introduit un
> risque qui n'existait pas dans le code source lui-même ? »

## 1. Décisions

Comme la Couche 3, il n'y a plus de LLM à qui redemander une génération à ce stade : **3
décisions seulement**.

| Décision  | Cas |
|-----------|-----|
| `PASS`    | Aucune violation, ou uniquement des violations sous le seuil de blocage de la politique |
| `CLEANED` | Au moins une violation a été corrigée automatiquement (réservé pour un futur scanner auto-correctif — voir section 5) |
| `BLOCKED` | Au moins une violation atteint le seuil de blocage de la politique en vigueur |

## 2. Architecture

```
build-security/
│
├── BuildSecurityService.ts          ← orchestrateur
├── DependencyVulnerabilityScanner.ts ← CVE connues (SCA réel)
├── SupplyChainScriptScanner.ts       ← postinstall/preinstall suspects
├── ClientSecretExposureScanner.ts    ← secrets exposés via préfixes publics (NEXT_PUBLIC_, ...)
├── BuildScriptScanner.ts             ← scripts package.json dangereux (build/start/dev/...)
├── LockfileIntegrityScanner.ts       ← lockfile absent/incohérent
├── BuildSecurityPolicy.ts            ← seuils PASS/CLEANED/BLOCKED selon le niveau de politique
├── BuildSecurityLogger.ts
├── BuildSecurityReport.ts
├── KnownVulnerabilityDatabase.ts     ← base CVE locale (voir section 4)
├── BuildSecurityUtils.ts             ← helpers partagés (score de risque, parsing semver, ...)
├── interfaces/index.ts
├── types/index.ts
├── tests/                            ← 33 tests (node:test)
└── index.ts
```

Chaque scanner implémente `IScanner` et a une seule responsabilité. Ils sont injectés dans
`BuildSecurityService`, ce qui permet de les tester isolément et de remplacer, par exemple,
`DependencyVulnerabilityScanner` par une implémentation branchée sur un vrai flux OSV.dev/Snyk en
production sans toucher à l'orchestrateur.

## 3. Flux

```
Projet assemblé (package.json + lockfile(s) + fichiers .env/source)
   ↓
Dependency Vulnerability Scan → Supply Chain Script Scan → Client Secret Exposure Scan
   → Build Script Scan → Lockfile Integrity Scan
   ↓
BuildSecurityPolicy.computeStatus(violations, policyLevel)
   ↓
violation CRITICAL (ou ≥ seuil de la politique) présente ?
   ↓ oui → BLOCKED
   ↓ non, mais correction auto appliquée → CLEANED
   ↓ non, rien détecté ou tout sous le seuil → PASS
   ↓
Image Security (Couche 5)
```

Le seuil de blocage dépend du niveau de politique (`LOW` / `MEDIUM` / `HIGH`) :

| Politique | Sévérités bloquantes |
|-----------|-----------------------|
| `HIGH`    | MEDIUM, HIGH, CRITICAL |
| `MEDIUM`  | HIGH, CRITICAL |
| `LOW`     | CRITICAL uniquement |

## 4. Ce qui différencie cette couche

**`ClientSecretExposureScanner` est le scanner le plus spécifique à la stack React/Next.js du
Security Engine.** Un scanner de secrets classique (comme la Couche 2, ou le second passage de la
Couche 3) cherche « y a-t-il une clé en dur dans le code ». Celui-ci cherche autre chose : « cette
variable, correctement nommée et jamais codée en dur, va-t-elle quand même finir dans le
JavaScript téléchargé par n'importe quel visiteur, à cause de son préfixe ? ». C'est le piège
classique `NEXT_PUBLIC_`/`REACT_APP_`/`VITE_` : le bundler inline la valeur dans le bundle client
dès que le nom de la variable matche le préfixe, indépendamment de son contenu. Le scanner croise
deux signaux — préfixe public connu **et** nom évoquant un secret (`API_KEY`, `TOKEN`,
`SECRET`, `PASSWORD`, `PRIVATE_KEY`, ...) — pour éviter de bloquer un `NEXT_PUBLIC_SITE_TITLE`
parfaitement légitime.

**`DependencyVulnerabilityScanner` fait du vrai SCA**, pas juste une vérification d'existence
comme le `DependencyGuard` de la Couche 2. En production, la base `KnownVulnerabilityDatabase.ts`
serait remplacée par un appel réseau vers OSV.dev / GitHub Advisory Database / Snyk ; pour ce
hackathon (et pour garder le module déterministe et testable hors ligne), elle contient une
sélection de CVE publiques et documentées (lodash CVE-2021-23337, minimist CVE-2021-44906,
node-fetch CVE-2022-0235, axios CVE-2021-3749, ejs CVE-2022-29078, json5 CVE-2022-46175, semver
CVE-2022-25883). Le scanner ne dépend que de la forme `KnownVulnerability` — brancher une vraie
source de données est un changement local, pas une réécriture.

## 5. Limite assumée : pas encore d'auto-correction

Contrairement au `ConfigSecurityScanner` de la Couche 3 (qui corrige automatiquement un cookie
sans `HttpOnly`/`Secure` ou un `CORS *`), aucun scanner de cette couche ne corrige automatiquement
aujourd'hui : on ne peut pas « réparer » en toute sécurité une dépendance vulnérable, un script
`postinstall` malveillant, un secret mal préfixé ou un lockfile désynchronisé sans exécuter de
vraies commandes de gestionnaire de paquets (`npm install`, bump de version, etc.), ce qui sort du
périmètre d'un scanner statique. Le contrat `PASS/CLEANED/BLOCKED` garde `CLEANED` comme résultat
de premier ordre pour qu'un futur scanner auto-correctif (par exemple un qui relève
automatiquement une version de dépendance épinglée vers le correctif connu) puisse s'y brancher
sans changer l'interface.

## 6. Entrées / Sorties

**Entrées** (`BuildSecurityInput`) :
- `files: FileEntry[]` — au minimum `package.json` ; fichiers `.env*` et fichiers source si
  disponibles (pour `ClientSecretExposureScanner`)
- `lockfiles: LockfileEntry[]` — 0, 1, ou plusieurs lockfiles détectés dans le projet assemblé
- `projectContext: ProjectContext`
- `securityPolicy: SecurityPolicyLevel`

**Sorties** (`BuildSecurityOutput`), même contrat commun que les Couches 1-3 : `status`,
`riskScore`, `violations`, `recommendations`, `executionTime`, `securityReport`.

## 7. Tests

33 tests (`node:test`), répartis :

| Fichier | Tests |
|---|---|
| `DependencyVulnerabilityScanner.test.ts` | 6 |
| `SupplyChainScriptScanner.test.ts` | 5 |
| `ClientSecretExposureScanner.test.ts` | 6 |
| `BuildScriptScanner.test.ts` | 5 |
| `LockfileIntegrityScanner.test.ts` | 4 |
| `BuildSecurityService.test.ts` (intégration) | 7 |

```bash
npm run build   # tsc -p . (strict, 0 erreur)
npm test        # node --test dist/build-security/tests/*.test.js
```

## 8. Bugs rencontrés et corrigés

Documentés honnêtement, comme pour la Couche 3.

1. **Signatures de scanner incohérentes avec l'interface.** Chaque scanner ne déclarait
   `scan(files: FileEntry[])` qu'avec un seul paramètre, alors que `IScanner` prévoit
   `scan(files, context, lockfiles?)`. TypeScript acceptait la classe individuellement (une
   méthode peut avoir moins de paramètres que l'interface qu'elle implémente), mais rejetait
   ensuite tout appel du type `scanner.scan(files, context)` sur le type concret, car le
   compilateur type-checke contre la signature réellement déclarée sur la classe, pas contre
   l'interface. Corrigé en alignant chaque scanner sur la signature complète.
2. **Détection de dépendance dans le lockfile trop naïve.** `LockfileIntegrityScanner`
   cherchait la sous-chaîne `"react"` pour savoir si `react` était présent dans le lockfile — mais
   un lockfile npm v2/v3 stocke l'entrée sous la forme `"node_modules/react"`, qui ne contient pas
   la sous-chaîne exacte `"react"` avec ses guillemets. Résultat : de faux positifs "lockfile
   désynchronisé" sur des projets parfaitement sains. Corrigé avec trois regex couvrant les formats
   réels (npm v1 `"react": {...}`, npm v2/v3 `"node_modules/react"`, yarn.lock `react@^18.0.0:`).
3. **Hypothèse de test incorrecte.** Un test d'intégration attendait 1 seule violation en
   passant un `lockfiles: []`, en oubliant que l'absence de lockfile déclenche elle-même une
   violation `LOCKFILE_INTEGRITY` (HIGH) — donc 2 violations, pas 1. Corrigé en isolant le scanner
   testé avec un lockfile valide plutôt qu'un lockfile absent.

Aucun de ces bugs n'a été découvert par une relecture manuelle — les trois sont sortis de
l'exécution réelle de la suite de tests (`node --test`), pas d'une inspection statique du code.
