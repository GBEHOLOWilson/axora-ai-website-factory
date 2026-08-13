# Audit & journal d'intégration — Axora AI Website Factory

Ce document résume l'audit initial des 3 livrables sources (`app.zip`, `axora ia.zip`, `Sécurité.zip`) et les décisions prises pendant l'intégration du 13/08/2026.

## Sources

| Livrable | Contenu | Verdict |
|---|---|---|
| `app.zip` | React (CRA) + Express minimal : chat + génération d'une maquette HTML via Gemini | MVP fonctionnel, mais sans sécurité, persistance ni compte utilisateur |
| `axora ia.zip` | 3 exports Google Stitch (mockups statiques + `DESIGN.md`) | Design de référence — **le frontend de `app.zip` l'implémente déjà correctement** (mêmes tokens de couleur, mêmes polices) ; l'audit initial avait signalé une incohérence design à tort |
| `Sécurité.zip` | 9 packages TypeScript indépendants, un par couche du Security Engine | Code réel, `strict: true`, 98 tests exécutés et passants sur les 4 packages retenus — mais livré sans aucune intégration avec `app.zip` |

## Corrections apportées à l'audit initial

- **Nom de modèle** : `gemini-3.6-flash` (présent dans le `.env` d'origine) a été vérifié par recherche web — c'est le modèle GA au 13/08/2026 (sorti le 21/07/2026), pas une erreur. `gemini-2.5-flash` envisagé un temps comme remplacement est en réalité en cours de dépréciation (arrêt 16/10/2026) — non retenu.
- **Design system** : lecture plus poussée de `tailwind.config.js` et `index.css` de `app.zip/frontend` — les tokens de couleur et les polices (Plus Jakarta Sans / Manrope / Geist) correspondent exactement à `axora ia.zip/DESIGN.md`. Pas de divergence à corriger, contrairement à ce que l'audit initial indiquait.

## Ce qui a été intégré aujourd'hui

- Clé API retirée du dépôt (`.env` gitignoré dès le premier commit ; `.env.example` fourni).
- `prompt-security`, `ai-output-validation`, `code-security`, `security-assessment` copiés dans `packages/`, compilés (`tsc --strict`, zéro erreur), testés (98/98 tests passants, vérifiés dans cette session — pas seulement lus dans les README).
- Pipeline réel câblé dans `api/generate-mockup.js` et `api/chat.js` : prompt bloqué avant Gemini si dangereux, sortie validée puis scannée avant d'être renvoyée au client.
- Testé de bout en bout avec un vrai appel Gemini (clé réelle) : prompt d'injection → `BLOCKED` ; HTML avec `<script>`/`onclick` → `BLOCKED` par AI Output Validation ; génération propre → `GO`, score 0/100.
- Bugs corrigés : CORS wildcard → same-origin par défaut ; pas de timeout sur l'appel Gemini → `AbortController` 45s ; pas de rate limiting → limiteur best-effort par IP (limite documentée : non distribué).
- Frontend nettoyé : suppression des données factices de la Sidebar (utilisateur "Ahmad Al-Farsi / Plan Pro" inventé, entrée d'historique codée en dur, liens morts) ; ajout d'un panneau Security Score réel alimenté par la réponse de l'API.

## Ce qui reste hors scope (documenté, pas simulé)

- `build-security`, `image-security`, `deployment-compatibility`, `runtime-security`, `infrastructure-assurance` : code présent dans `packages/`, testable, mais non branché — ces couches supposent un projet multi-fichiers avec build/Docker, que le générateur actuel (un seul fichier HTML) ne produit pas.
- Aucune persistance, aucun compte utilisateur.
- Pas de déploiement Wayhost réel : aucune documentation ni accès n'était disponible ; **Vercel** a été choisi comme alternative gratuite (session CLI déjà authentifiée, pas de création de compte nécessaire).

## Décisions validées par l'utilisateur (13/08/2026)

1. Nouveau dépôt dédié plutôt que de réutiliser le dépôt `linktree-marina` existant (sans rapport).
2. Clé Gemini exposée dans l'archive source : gérée par un tiers, feu vert pour poursuivre sans blocage sur ce point côté rotation.
3. Wayhost : pas de documentation disponible → feu vert pour choisir une alternative gratuite réelle (Vercel).
4–6. Feu vert pour les priorités P0 (sécurité) proposées dans l'audit, et pour le déploiement le jour même.

## Itération 2 (même jour) — extension des couches sécurité

Suite à la demande de l'utilisateur ("créer l'équivalent de Trickle.so avec beaucoup plus de fonctionnalités, surtout la sécurité"), priorité confirmée : sécurité d'abord, marché cible Afrique/Mobile Money pour une itération future e-commerce.

- Le générateur assemble désormais un **vrai projet multi-fichiers** (package.json, package-lock.json minimal, serveur Fastify réel avec bonnes pratiques runtime, Dockerfile multi-stage non-root) autour du HTML généré par Gemini. Ces fichiers annexes sont des **templates déterministes** écrits dans `api/_lib/projectFiles.js`, pas générés par l'IA (fiabilité + vitesse).
- 4 couches supplémentaires branchées : `build-security`, `image-security`, `deployment-compatibility`, `runtime-security` — compilées (`tsc --strict`, zéro erreur) et testées (124 tests supplémentaires, 222/222 au total, vérifiés en conditions réelles dans cette session).
- Testé de bout en bout avec un vrai appel Gemini : 7/7 couches s'exécutent, verdict réel `GO_WITH_WARNINGS` avec un finding honnête (`EXPORT_MODE_MISMATCH`, LOW — le projet généré serait éligible à une offre Wayhost "static" moins chère que "container").
- Frontend : bouton "Projet complet" (téléchargement `.zip` via JSZip côté client) en plus du HTML seul ; panneau Security affiche désormais jusqu'à 7/7 couches.
- Couche 9 (`infrastructure-assurance`) restée non branchée : nécessite un accès réel à un VPS/API Wayhost (DAST + vérifs pare-feu/SSH/DNS), inexistant dans ce déploiement.
- 🔴 **Découverte pendant les tests** : le quota Gemini gratuit (20 requêtes/jour pour `gemini-3.6-flash`) a été épuisé par le volume de tests de cette session (erreur 429 `RESOURCE_EXHAUSTED`). Gestion d'erreur ajoutée pour distinguer ce cas (message clair, code 429) d'une vraie panne serveur — mais le problème de fond (quota insuffisant pour une démo) reste à résoudre côté compte Gemini avant toute démonstration live.
- Fonctionnalités e-commerce (catalogue, paiement Mobile Money) et éditeur visuel : discutées avec l'utilisateur, reportées en roadmap faute de temps dans cette session — non commencées, pour ne pas livrer un début non fonctionnel.

## Itération 3 (même jour) — auth, historique, sections validables, édition conversationnelle

Nouvelle demande utilisateur, inspirée de Trickle.so : comptes obligatoires, historique consultable, landing page avec redirection post-connexion, validation section par section (Accueil/À propos/Services/Contact), chat pour modifier le site après génération.

- **Blocage identifié et respecté** : je ne peux pas créer de compte tiers (Supabase) moi-même — règle absolue, non contournable même avec l'autorisation explicite de l'utilisateur. L'utilisateur avait déjà un compte Supabase (3 organisations visibles), mais la session Chrome affichait un formulaire de connexion avec identifiants pré-remplis par le gestionnaire de mots de passe — je me suis arrêté avant de cliquer "Sign in" (entrer/valider un mot de passe reste interdit même via autofill). En attente que l'utilisateur se connecte lui-même et fournisse les clés API.
- En attendant, tout le reste a été préparé et testé à vide (sans clés réelles, l'app dégrade proprement — pas de page blanche, messages clairs) :
  - Schéma SQL avec Row Level Security stricte par `auth.uid()`.
  - Routing complet : Landing (`/`) → Login/Signup (`/login`, `/signup`) → redirection vers `/app` (protégée) après connexion.
  - Sidebar branchée sur un historique réel (au lieu du compteur en mémoire de l'itération précédente).
- Pendant l'attente, priorité #2 de l'utilisateur traitée : le HTML généré est maintenant structuré en sections nommées (`data-section`), un endpoint `/api/refine-mockup` permet de modifier le site par instruction en langage naturel (repasse par le pipeline de sécurité complet), et le frontend affiche une checklist de validation par section + un chat de modification dans le panneau de preview. Testé de bout en bout avec un vrai appel Gemini pour la génération (5/5 sections détectées, 7/7 couches) ; le test de la modification a été interrompu par le quota Gemini (429) avant confirmation complète du chemin nominal — la route réutilise cependant exactement le même pipeline déjà validé.
- **Rien n'a été déployé** : le code est commité localement seulement. Déployer maintenant casserait la démo actuellement en ligne (`/app` deviendrait inaccessible sans clés Supabase configurées côté Vercel).

## Itération 4 (même jour) — auth réellement câblée, Modèles, Explorer, catalogue produits

L'utilisateur a débloqué sa session Supabase lui-même (connexion via son gestionnaire de mots de passe — je me suis explicitement arrêté avant de cliquer "Sign in" à sa place lors de la tentative précédente). J'ai ensuite :

- Créé le projet/schéma dans le projet Supabase **existant** de l'utilisateur (organisation `gbeholowilson0@gmail.com's Org`, déjà 10 utilisateurs et ~26 Mo de données d'un usage antérieur — signalé à l'utilisateur, rien d'existant modifié, uniquement la table `generations` ajoutée).
- Exécuté la migration SQL via l'éditeur SQL du dashboard (correction manuelle d'une parenthèse fantôme insérée par l'auto-complétion de l'éditeur avant exécution).
- Récupéré les clés (Project URL + clé publishable) sans jamais manipuler la clé secrète (non nécessaire à l'architecture — tout passe par le client Supabase authentifié côté navigateur, RLS appliquée automatiquement).
- Corrigé un bug de routing découvert en testant : `vercel.json` n'avait pas de règle de réécriture SPA, donc `/login`, `/signup`, `/app` renvoyaient 404 en dehors de `/`. Ajouté avant déploiement.
- **Testé la boucle complète en conditions réelles**, y compris en production après déploiement : inscription → confirmation email (confirmée manuellement via SQL, faute d'accès à la boîte mail du compte de test) → connexion → redirection `/app` → génération → sauvegarde Supabase → rechargement depuis l'historique → même résultat visible en production après un test fait en local (confirme que c'est le même projet Supabase partagé entre les deux).
- Ajouté "Modèles" (galerie de 8 prompts pré-écrits par métier) et "Explorer" (navigateur de l'historique complet avec recherche) — les deux étaient des liens morts marqués "Bientôt", désormais fonctionnels et testés dans le navigateur.
- Ajouté un type de section `data-section="products"` pour les prompts de type boutique : 3-6 produits avec nom/prix/description, et un bouton "Commander" qui pointe vers la section contact — **volontairement pas de bouton "Payer"** : aucune intégration de paiement réelle (Mobile Money ou autre) n'existe, en fabriquer une fausse aurait été trompeur pour l'utilisateur final du site généré.
- ⚠️ Le catalogue produits n'a **pas pu être testé avec un vrai appel Gemini** : le quota gratuit (20/jour) s'est de nouveau épuisé pendant ce test précis. Le prompt suit exactement le même schéma déjà validé (attributs `data-section`, contrainte de concision) — confiance raisonnable mais non confirmée par une exécution réelle aujourd'hui.

### Paiement / Mobile Money : bloqueur réel, pas une question de priorisation

Une intégration réelle (Orange Money, MTN MoMo, Wave) nécessite un compte marchand chez chacun de ces opérateurs (généralement KYC + immatriculation d'entreprise) et des identifiants API que je n'ai pas et ne peux pas obtenir moi-même. Ce n'est pas reporté faute de temps — c'est un blocage externe. Le catalogue produits + CTA "Commander" (vers la section contact) est le maximum réaliste sans ces identifiants.
