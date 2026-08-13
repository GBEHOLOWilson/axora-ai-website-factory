# Axora AI — AI Website Factory

**EPITNET 2026 — ITNET Technologies × EPITECH Afrique**

Génère un projet de site déployable (HTML + serveur Fastify + Dockerfile) à partir d'une description en langage naturel, avec un pipeline de sécurité **réellement exécuté** — pas simulé — entre le modèle et l'utilisateur.

---

## 1. Project Overview

L'utilisateur décrit un site en français ("Un site vitrine pour une agence de cybersécurité au Bénin"). La description passe par un contrôle de sécurité **avant** d'atteindre le modèle (Gemini), le modèle génère une page HTML/Tailwind autonome, cette sortie est validée puis assemblée dans un vrai projet déployable (package.json, lockfile, serveur Fastify, Dockerfile). 7 couches du Security Engine s'exécutent sur ce projet et produisent un score de risque et un verdict réels (`GO` / `GO_WITH_WARNINGS` / `NO_GO`), affichés dans l'UI. Le projet complet est téléchargeable en `.zip`.

Ce dépôt est le résultat de la fusion de trois livrables développés séparément (frontend/backend applicatif, mockups de design, moteur de sécurité TypeScript à 9 couches) — voir `docs/AUDIT.md` pour le détail de cette intégration et ce qui reste hors scope.

## 2. Features

| Fonctionnalité | Statut |
|---|---|
| Chat conversationnel (Gemini) | ✅ Implémenté |
| Génération de site + assemblage projet complet (HTML/serveur/Docker) | ✅ Implémenté |
| Téléchargement du projet complet en `.zip` | ✅ Implémenté |
| Comptes utilisateurs (Supabase Auth, email + mot de passe) | ✅ Implémenté et testé en production |
| Landing page + redirection post-connexion vers l'app | ✅ Implémenté |
| Historique des générations (persisté, scopé par utilisateur, RLS) | ✅ Implémenté et testé en production |
| Validation par section (checklist Accueil/À propos/Services/Contact...) | ✅ Implémenté |
| Modification du site après génération par instruction en langage naturel | ✅ Implémenté (`/api/refine-mockup`) |
| Galerie de modèles ("Modèles" — prompts pré-écrits par métier) | ✅ Implémenté |
| Explorer (navigateur de l'historique complet, avec recherche) | ✅ Implémenté |
| Catalogue produits pour les prompts e-commerce (`data-section="products"`) | ✅ Implémenté, ⚠️ non confirmé par un test Gemini réel (quota épuisé pendant le test) |
| Prompt Security (avant l'appel au modèle) | ✅ Implémenté et branché |
| AI Output Validation (sur le HTML généré) | ✅ Implémenté et branché |
| Code Security (scan du HTML) | ✅ Implémenté et branché |
| Build Security (scan package.json + lockfile) | ✅ Implémenté et branché |
| Image Security (scan statique du Dockerfile) | ✅ Implémenté et branché |
| Deployment Compatibility (le projet assemblé est-il déployable ?) | ✅ Implémenté et branché |
| Runtime Security (scan du serveur Fastify généré) | ✅ Implémenté et branché |
| Security Assessment Report (score + verdict réel sur 7 couches, visible dans l'UI) | ✅ Implémenté et branché |
| Rate limiting | ⚠️ Best-effort (mémoire locale, non distribué — voir Limitations) |
| Infrastructure Assurance (DAST, pare-feu/SSH/DNS Wayhost) | 🟡 Code réel et testé dans `packages/`, **non branché** (nécessite un accès réel à un VPS/API Wayhost) |
| Paiement / Mobile Money (Orange Money, MTN, Wave) | ❌ **Bloqueur externe** : nécessite un compte marchand + identifiants API que je ne peux ni créer ni obtenir moi-même. Pas de faux bouton "Payer" — voir Limitations. |
| Checkout / catalogue complet type e-commerce (panier, stock, commandes) | ❌ Hors scope — voir Roadmap |

## 3. Architecture

```
web/            React (CRA + Tailwind) — chat + preview + Security Score + téléchargement zip

api/            Fonctions serverless Vercel (Node, CommonJS)
  ├─ chat.js               POST /api/chat
  ├─ generate-mockup.js    POST /api/generate-mockup
  └─ _lib/
      ├─ gemini.js         appel Gemini (timeout, modèle configurable, erreurs de quota distinguées)
      ├─ security.js       câblage vers packages/* — 7 couches
      ├─ projectFiles.js   assemble le projet déployable (templates déterministes, pas générés par l'IA)
      ├─ rateLimit.js       limiteur best-effort par IP
      └─ cors.js            CORS restrictif (same-origin par défaut)

packages/       TECH ONE Security Engine (TypeScript, compilé en dist/)
  ├─ prompt-security          Couche 1 — branchée
  ├─ ai-output-validation     Couche 2 — branchée
  ├─ code-security            Couche 3 — branchée
  ├─ build-security           Couche 4 — branchée
  ├─ image-security           Couche 5 — branchée
  ├─ deployment-compatibility Couche 6 — branchée
  ├─ runtime-security         Couche 7 — branchée
  ├─ security-assessment      Couche 8 — agrège les 7 couches ci-dessus
  └─ infrastructure-assurance Couche 9 — code prêt, non branché (nécessite un VPS Wayhost réel)
```

## 4. AI Architecture

- Modèle : Gemini (`gemini-3.6-flash` par défaut, configurable via `GEMINI_MODEL`).
- Le prompt utilisateur passe par `PromptSecurityService.evaluate()` avant tout appel au modèle : `PASS` (inchangé) / `CLEANED` (nettoyé, la version nettoyée est envoyée) / `BLOCKED` (le modèle n'est jamais appelé).
- Seul le **HTML** est généré par le modèle. Le reste du projet (package.json, lockfile, serveur Fastify, Dockerfile) est un **template déterministe** écrit dans `api/_lib/projectFiles.js` — pas généré par l'IA. Deux raisons : fiabilité (la config de déploiement ne dépend pas d'un LLM qui peut halluciner) et vitesse (tout générer par IA ferait exploser le temps de réponse, déjà proche du plafond de 60s des fonctions Vercel).
- La sortie du modèle est traitée comme **non fiable par défaut** : `AIOutputValidationService.validate()` puis `CodeSecurityService.scan()` avant d'être assemblée dans le projet. Si l'une des deux couches bloque, rien n'est transmis.
- Timeout explicite (`AbortController`, 58s par défaut) sur l'appel Gemini.
- ⚠️ **Quota Gemini free tier** : 20 requêtes/jour pour `gemini-3.6-flash` sur une clé gratuite. Voir section 15 (Limitations) — point critique pour une démo.

## 5. Security Architecture

Voir `packages/*/README.md` pour le détail de chaque couche (algorithme de score documenté, ce qui est réellement testé vs simulé). Pipeline actif :

```
Prompt utilisateur
   │
   ▼
[1. Prompt Security] ──BLOCKED──► requête rejetée, Gemini jamais appelé
   │ PASS / CLEANED
   ▼
Gemini (génère le HTML uniquement)
   │
   ▼
[2. AI Output Validation] ──BLOCKED/RETRY──► réponse rejetée
   │ PASS / CLEANED
   ▼
[3. Code Security] ──BLOCKED──► réponse rejetée
   │ PASS / CLEANED
   ▼
Assemblage du projet (package.json, lockfile, server.js, Dockerfile — templates déterministes)
   │
   ├──► [4. Build Security]            (package.json + lockfile)
   ├──► [5. Image Security]            (Dockerfile)
   ├──► [6. Deployment Compatibility]  (projet assemblé complet)
   └──► [7. Runtime Security]          (server.js)
   │
   ▼
[8. Security Assessment Report] → verdict GO / GO_WITH_WARNINGS / NO_GO + score/100
   │
   ▼
HTML + projet zip + rapport renvoyés au frontend (panneau Security)
```

Le score et le verdict affichés dans l'UI sont calculés à partir des résultats réels des 7 couches ci-dessus — jamais inventés. L'UI indique `X/7 couches câblées` (7/7 en usage normal ; moins si une couche amont a bloqué avant d'atteindre les suivantes — ex: Prompt Security bloque → seule cette couche a tourné).

**Couche 9 (Infrastructure Assurance)** reste volontairement non branchée : elle fait de vraies requêtes HTTP contre une URL Wayhost en ligne (DAST) et vérifie pare-feu/SSH/DNS via l'API Wayhost — rien de tout ça n'existe dans ce déploiement Vercel. L'activer produirait un résultat simulé, contraire à la règle de vérité du projet.

## 6. DevSecOps

Aucun pipeline CI/CD n'est configuré dans ce dépôt à ce stade (pas de `.github/workflows`). Les tests des 8 packages branchés sont exécutés manuellement (voir `npm run test:packages`) et passent (222/222 tests au moment de cette intégration, vérifiés en conditions réelles — pas seulement lus dans les README). Ajouter un pipeline GitHub Actions minimal (`npm ci && npm run build:packages && npm run test:packages`) est une amélioration simple listée en Roadmap.

## 7. Tech Stack

- Frontend : React 18, Tailwind CSS, Create React App, JSZip (téléchargement du projet)
- Backend : Node.js, fonctions serverless Vercel (pas de framework HTTP — handlers natifs)
- Projet généré : Fastify (serveur), Docker (multi-stage, non-root)
- IA : Google Gemini API (REST)
- Sécurité : TypeScript strict, packages internes compilés en CommonJS
- Hébergement : Vercel (Hobby)

## 8. Installation

```bash
git clone <url-du-depot>
cd axora-ai-website-factory
npm install                 # dépendances racine (typescript/tsx pour les packages)
npm install --prefix web    # dépendances frontend
npm run build:packages      # compile les 8 packages sécurité (dist/ déjà commit, mais régénérable)
cp .env.example .env        # puis renseigner GEMINI_API_KEY
```

## 9. Environment Variables

Voir `.env.example`. Variable obligatoire : `GEMINI_API_KEY`. Le reste a des valeurs par défaut raisonnables.

## 10. Development

```bash
# Frontend seul (proxy vers une API déjà déployée ou tournant ailleurs)
npm start --prefix web

# Pipeline complet en local avec la CLI Vercel (recommandé)
npx vercel dev
```

## 11. Testing

```bash
npm run test:packages
```

Exécute les suites réelles des 8 packages branchés (Jest pour prompt-security, runner natif Node via `tsx --test` pour les autres). 222/222 tests passent. Aucun test n'est simulé ou pré-rempli.

## 12. Docker

Le projet **généré** par la plateforme inclut un Dockerfile réel (multi-stage, image `node:20-alpine` pinnée, utilisateur non-root, healthcheck) — scanné à chaque génération par `packages/image-security`. Le déploiement de la plateforme **elle-même** (ce dépôt) n'utilise pas Docker : Vercel serverless.

## 13. Deployment

Déployé sur **Vercel** (Hobby, gratuit, session CLI déjà authentifiée sur la machine de build). Wayhost n'a pas pu être utilisé : aucune documentation ni accès API n'était disponible au moment de cette itération (voir `docs/AUDIT.md`). `npx vercel --prod` déploie `web/` (build statique) + `api/` (fonctions serverless) sur un seul projet, même origine.

## 14. Security Model

- Aucun secret dans le code : `GEMINI_API_KEY` lu uniquement depuis les variables d'environnement.
- CORS restrictif par défaut (same-origin ; `ALLOWED_ORIGIN` pour un cas explicite).
- Rate limiting best-effort par IP (voir Limitations).
- HTML généré par l'IA affiché dans un `<iframe sandbox="allow-scripts">` (pas de `allow-same-origin`).
- Le projet **généré** applique de vraies pratiques runtime (headers de sécurité, rate limiting, bodyLimit explicite, gestion d'erreur sans fuite de stack trace, handlers de résilience process) — scannées à chaque génération par `packages/runtime-security`.
- Voir `docs/AUDIT.md` pour l'historique : une clé API réelle était présente en clair dans l'archive source d'origine et a été retirée de ce dépôt dès le premier commit.

## 15. Limitations

- 🔴 **Quota Gemini gratuit : 20 requêtes/jour pour `gemini-3.6-flash`.** Épuisé plusieurs fois pendant les tests de cette intégration (erreur 429 "Quota Gemini journalier atteint", gérée proprement mais pas résolue côté compte). **Avant toute démo, obtenir une clé avec un quota plus élevé ou attendre le renouvellement quotidien** — sinon la démo peut s'arrêter en plein milieu.
- 🔴 **Paiement / Mobile Money non implémenté — bloqueur externe, pas un choix.** Une intégration réelle (Orange Money, MTN MoMo, Wave) nécessite un compte marchand chez l'opérateur (KYC, souvent immatriculation d'entreprise) et des identifiants API que je ne peux ni créer ni obtenir moi-même. Le catalogue produits généré inclut un CTA "Commander" vers la section contact, jamais un faux bouton "Payer".
- Le catalogue produits (`data-section="products"`) n'a pas été confirmé par un test Gemini réel — le quota s'est épuisé pendant ce test précis. Le prompt suit le même schéma déjà validé pour les autres sections.
- Le rate limiting applicatif est en mémoire par instance serverless : pas de protection distribuée fiable (nécessiterait Upstash Redis/Vercel KV).
- Un seul fichier HTML de contenu par génération — pas de site multi-pages.
- Le Dockerfile/serveur/package.json générés sont des templates déterministes (mêmes fichiers à chaque génération, seul le HTML change).
- Infrastructure Assurance (couche 9) non branchée — nécessite un accès réel à un VPS/API Wayhost.
- Pas de déploiement Wayhost réel (pas d'accès/documentation disponible) — Vercel utilisé comme alternative gratuite fonctionnelle.
- Le projet Supabase réutilisé pour l'auth/historique appartenait déjà à l'utilisateur avant cette intégration (10 comptes, ~26 Mo de données pré-existants) — seule la table `generations` a été ajoutée, rien d'existant modifié.

## 16. Roadmap

1. **Obtenir un quota Gemini viable pour la démo** (priorité immédiate, voir Limitations).
2. Intégration Mobile Money (Orange Money/MTN/Wave) — dès que l'utilisateur a un compte marchand + identifiants API auprès d'un de ces opérateurs.
3. Checkout complet (panier, gestion de stock, suivi de commande) au-delà du catalogue produits actuel.
4. Générateur multi-pages (au-delà d'un seul fichier HTML par génération).
5. Pipeline CI (GitHub Actions) exécutant `build:packages` + `test:packages` sur chaque PR.
6. Rate limiting distribué (Upstash Redis / Vercel KV).
7. Infrastructure Assurance (couche 9) + intégration Wayhost réelle si accès/API obtenus.
8. Confirmer le catalogue produits (`data-section="products"`) par un test Gemini réel dès que le quota le permet.
