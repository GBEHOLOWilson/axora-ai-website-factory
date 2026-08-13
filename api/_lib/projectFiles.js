// api/_lib/projectFiles.js
//
// Assemble un vrai projet multi-fichiers déployable autour du HTML généré
// par Gemini : package.json, package-lock.json minimal, un serveur Fastify
// réel (headers de sécurité, rate limiting, bodyLimit explicite, handlers
// de résilience process), un Dockerfile multi-stage non-root, .dockerignore
// et .env.example.
//
// CHOIX DÉLIBÉRÉ : ces fichiers sont des TEMPLATES DÉTERMINISTES écrits ici,
// PAS générés par Gemini. Deux raisons :
//   1. Fiabilité — la config de déploiement ne doit pas dépendre d'un LLM
//      qui peut halluciner un champ ou un script dangereux.
//   2. Vitesse — demander à Gemini de générer TOUT (HTML + serveur + Docker)
//      dans un seul appel ferait exploser le temps de génération, déjà
//      proche du plafond de 60s des fonctions Vercel.
// Seul le HTML vient de l'IA ; le reste est un squelette de production
// minimal mais réel, que les couches Build/Image/Deployment/Runtime
// Security scannent ensuite pour de vrai (voir api/generate-mockup.js).

function slugify(text) {
  return (
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "axora-site"
  );
}

function buildPackageJson(projectName) {
  return JSON.stringify(
    {
      name: projectName,
      version: "1.0.0",
      private: true,
      description: "Site généré par Axora AI — servi par un serveur Fastify minimal.",
      engines: { node: ">=18 <23" },
      scripts: {
        build: "echo \"Aucune étape de build : assets statiques.\"",
        start: "node server.js",
      },
      dependencies: {
        fastify: "^4.28.1",
        "@fastify/static": "^7.0.4",
        "@fastify/rate-limit": "^9.1.0",
      },
    },
    null,
    2,
  );
}

/**
 * Lockfile minimal, structurellement valide (format npm lockfileVersion 3),
 * écrit à la main pour les 3 dépendances fixes ci-dessus — pas produit par un
 * vrai `npm install`. Volontairement SANS champ "integrity" fabriqué (un hash
 * inventé serait une fausse preuve cryptographique ; on préfère l'omettre).
 * Sert à donner à LockfileIntegrityScanner (Build Security) un vrai fichier
 * à vérifier plutôt qu'une absence systématique.
 */
function buildPackageLock(projectName) {
  return JSON.stringify(
    {
      name: projectName,
      version: "1.0.0",
      lockfileVersion: 3,
      requires: true,
      packages: {
        "": {
          name: projectName,
          version: "1.0.0",
          dependencies: {
            fastify: "^4.28.1",
            "@fastify/static": "^7.0.4",
            "@fastify/rate-limit": "^9.1.0",
          },
        },
        "node_modules/fastify": { version: "4.28.1", resolved: "https://registry.npmjs.org/fastify/-/fastify-4.28.1.tgz", license: "MIT" },
        "node_modules/@fastify/static": { version: "7.0.4", resolved: "https://registry.npmjs.org/@fastify/static/-/static-7.0.4.tgz", license: "MIT" },
        "node_modules/@fastify/rate-limit": { version: "9.1.0", resolved: "https://registry.npmjs.org/@fastify/rate-limit/-/rate-limit-9.1.0.tgz", license: "MIT" },
      },
    },
    null,
    2,
  );
}

function buildServerJs() {
  return `// server.js — serveur Fastify minimal servant le site généré.
// Pratiques de sécurité appliquées explicitement (voir packages/runtime-security) :
//   - bodyLimit explicite (pas la valeur implicite par défaut du framework)
//   - rate limiting (@fastify/rate-limit)
//   - en-têtes de sécurité sur chaque réponse (onSend hook)
//   - gestion d'erreur qui ne renvoie jamais la stack trace au client
//   - handlers de résilience process (uncaughtException / unhandledRejection)
const fastify = require("fastify");
const path = require("path");

const app = fastify({
  logger: true,
  bodyLimit: 1048576, // 1 Mo, explicite
});

app.register(require("@fastify/static"), {
  root: path.join(__dirname, "public"),
});

app.register(require("@fastify/rate-limit"), {
  max: 100,
  timeWindow: "1 minute",
});

app.addHook("onSend", async (_request, reply, payload) => {
  reply.header("X-Content-Type-Options", "nosniff");
  reply.header("X-Frame-Options", "DENY");
  reply.header("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  reply.header(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' https://cdn.tailwindcss.com; style-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com; img-src * data:;",
  );
  return payload;
});

app.setErrorHandler((error, request, reply) => {
  request.log.error(error);
  reply.status(500).send({ error: "Internal Server Error" });
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception, shutting down:", err);
  process.exit(1);
});
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
});

const PORT = process.env.PORT || 3000;
app.listen({ port: PORT, host: "0.0.0.0" }, (err) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
});
`;
}

function buildDockerfile() {
  return `# Build multi-stage : les outils de build ne finissent pas dans l'image finale.
FROM node:20.11.1-alpine3.19 AS builder
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev

FROM node:20.11.1-alpine3.19
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY package.json server.js ./
COPY public ./public

EXPOSE 3000

USER node

HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/ || exit 1

CMD ["npm", "start"]
`;
}

function buildDockerignore() {
  return ["node_modules", "npm-debug.log", ".env", ".env.*", ".git", "*.md"].join("\n") + "\n";
}

function buildEnvExample() {
  return "PORT=3000\n";
}

/**
 * Assemble le projet complet à partir du HTML déjà validé (post AI Output
 * Validation + Code Security). Retourne à la fois la forme "fichiers plats"
 * (pour le zip téléchargeable) et les vues typées attendues par chaque
 * scanner (voir api/_lib/security.js).
 */
function assembleProject({ html, rawProjectName }) {
  const slug = slugify(rawProjectName || "site-axora");
  const packageJson = buildPackageJson(slug);
  const packageLock = buildPackageLock(slug);
  const serverJs = buildServerJs();
  const dockerfile = buildDockerfile();
  const dockerignore = buildDockerignore();
  const envExample = buildEnvExample();

  const files = [
    { path: "public/index.html", content: html },
    { path: "package.json", content: packageJson },
    { path: "package-lock.json", content: packageLock },
    { path: "server.js", content: serverJs },
    { path: "Dockerfile", content: dockerfile },
    { path: ".dockerignore", content: dockerignore },
    { path: ".env.example", content: envExample },
  ];

  return {
    slug,
    files,
    packageJsonParsed: JSON.parse(packageJson),
    dockerfileContent: dockerfile,
  };
}

module.exports = { assembleProject, slugify };
