// api/_lib/security.js
//
// Point de câblage réel entre le pipeline de génération (api/generate-mockup.js,
// api/chat.js) et le Security Engine TECH ONE (packages/*), compilé en JS dans
// packages/*/dist. 7 des 9 couches sont branchées :
//
//   1. prompt-security          -> avant l'appel Gemini (protège l'entrée)
//   2. ai-output-validation     -> sur le HTML renvoyé par Gemini (protège la sortie)
//   3. code-security            -> scan du fichier HTML final
//   4. build-security           -> scan package.json + lockfile du projet assemblé
//   5. image-security           -> scan statique du Dockerfile généré
//   6. deployment-compatibility -> vérifie que le projet assemblé est déployable
//   7. runtime-security         -> scan statique du serveur Fastify généré
//   8. security-assessment      -> agrège les 7 couches ci-dessus en un score/verdict
//
// infrastructure-assurance (couche 9) reste NON câblée : elle suppose un accès
// réel à l'API/VPS Wayhost (DAST contre une URL en ligne, vérif pare-feu/SSH/DNS)
// qui n'existe pas dans ce déploiement Vercel — l'activer produirait un résultat
// simulé, contraire à la règle de vérité du projet. Voir README.md.

const {
  createPromptSecurityService,
} = require("../../packages/prompt-security/dist/index.js");
const {
  createAIOutputValidationService,
} = require("../../packages/ai-output-validation/dist/index.js");
const {
  createCodeSecurityService,
} = require("../../packages/code-security/dist/index.js");
const {
  createSecurityAssessmentService,
} = require("../../packages/security-assessment/dist/index.js");
const {
  BuildSecurityService,
} = require("../../packages/build-security/dist/build-security/index.js");
const {
  createImageSecurityService,
} = require("../../packages/image-security/dist/index.js");
const {
  createDeploymentCompatibilityService,
} = require("../../packages/deployment-compatibility/dist/index.js");
const {
  createRuntimeSecurityService,
} = require("../../packages/runtime-security/dist/index.js");

const promptSecurity = createPromptSecurityService();
const aiOutputValidation = createAIOutputValidationService("MEDIUM");
const codeSecurity = createCodeSecurityService("MEDIUM");
const buildSecurity = new BuildSecurityService();
const imageSecurity = createImageSecurityService();
const deploymentCompatibility = createDeploymentCompatibilityService();
const runtimeSecurity = createRuntimeSecurityService();
const securityAssessment = createSecurityAssessmentService();

/** Convertit une sévérité numérique (0-100) en bande LOW/MEDIUM/HIGH/CRITICAL,
 * pour les modules dont le contrat interne utilise un score par violation plutôt
 * qu'une bande déjà nommée (Prompt Security, Image Security). Seuils cohérents
 * avec RiskLevel de prompt-security (SAFE<=20, LOW<=40, MEDIUM<=60, HIGH<=80). */
function severityBand(score) {
  if (score <= 40) return "LOW";
  if (score <= 60) return "MEDIUM";
  if (score <= 80) return "HIGH";
  return "CRITICAL";
}

async function checkPrompt({ prompt, userId, projectId, projectType, ipAddress }) {
  return promptSecurity.evaluate({
    prompt,
    userId: userId || "anonymous",
    projectId: projectId || "axora-generation",
    projectType: projectType || "landing-page",
    securityPolicy: "MEDIUM",
    ipAddress,
  });
}

async function checkGeneratedHtml({ html, projectId, projectType }) {
  const projectContext = {
    projectId: projectId || "axora-generation",
    projectType: projectType || "landing-page",
    securityPolicyLevel: "MEDIUM",
  };

  const validation = await aiOutputValidation.validate({
    rawOutput: { files: [{ path: "index.html", content: html }], dependencies: [] },
    projectContext,
    retryCount: 0,
    maxRetries: 1,
  });

  let codeResult = null;
  if (validation.status !== "BLOCKED" && validation.status !== "RETRY") {
    const sanitizedFiles =
      validation.sanitizedOutput && validation.sanitizedOutput.files
        ? validation.sanitizedOutput.files
        : [{ path: "index.html", content: html }];

    codeResult = await codeSecurity.scan({
      project: { files: sanitizedFiles },
      projectContext,
    });
  }

  return { validation, codeResult };
}

/**
 * Couches 4-7 : s'exécutent sur le projet complet assemblé (package.json,
 * lockfile, server.js, Dockerfile — voir _lib/projectFiles.js), une fois le
 * HTML validé par les couches 2-3. Contrairement au HTML, ces fichiers sont
 * des templates déterministes écrits par l'application, pas générés par
 * Gemini — mais ils sont scannés pour de vrai, comme n'importe quel projet.
 */
async function checkAssembledProject({ project, projectId, projectType }) {
  const buildContext = { projectId: projectId || "axora-generation", userId: "anonymous", projectType: projectType || "landing-page" };

  const packageJsonFile = project.files.find((f) => f.path === "package.json");
  const lockfileFile = project.files.find((f) => f.path === "package-lock.json");
  const dockerfileFile = project.files.find((f) => f.path === "Dockerfile");
  const serverFile = project.files.find((f) => f.path === "server.js");

  // 4. Build Security — synchrone
  const buildResult = buildSecurity.analyze({
    files: project.files.filter((f) => f.path === "package.json" || f.path.endsWith(".env") || f.path.endsWith(".env.example") || f.path === "server.js"),
    lockfiles: lockfileFile ? [{ name: "package-lock.json", content: lockfileFile.content }] : [],
    projectContext: buildContext,
    securityPolicy: "MEDIUM",
  });

  // 5. Image Security — sur le Dockerfile uniquement
  const imageResult = await imageSecurity.evaluate({
    dockerfile: { content: dockerfileFile ? dockerfileFile.content : "" },
    projectId: projectId || "axora-generation",
    projectType: projectType || "landing-page",
    securityPolicy: "MEDIUM",
  });

  // 6. Deployment Compatibility — sur le projet assemblé (offre "container" car Dockerfile fourni)
  const deployResult = await deploymentCompatibility.check({
    project: {
      files: project.files,
      packageJson: JSON.parse(packageJsonFile ? packageJsonFile.content : "{}"),
    },
    declaredPort: 3000,
    wayhostOffer: "container",
    supportedNodeVersions: [18, 20, 22],
    projectContext: { projectId: projectId || "axora-generation", projectType: projectType || "landing-page" },
  });

  // 7. Runtime Security — sur le serveur généré
  const runtimeResult = runtimeSecurity.run({
    files: serverFile ? [{ path: "server.js", content: serverFile.content }] : [],
    projectContext: { projectId: projectId || "axora-generation", projectType: projectType || "landing-page", sensitivity: "MEDIUM" },
  });

  return { buildResult, imageResult, deployResult, runtimeResult };
}

function promptResultToUpstream(promptResult) {
  return {
    layer: "PromptSecurity",
    status: promptResult.status,
    scoreKind: "RISK",
    score: promptResult.riskScore,
    violations: promptResult.detectedThreats.map((t) => ({
      category: t.category,
      severity: severityBand(t.severity),
      detail: t.description,
      autoFixable: t.cleanable,
      fixed: promptResult.status === "CLEANED",
    })),
    recommendations: promptResult.recommendations,
    executionTime: `${promptResult.executionTimeMs}ms`,
  };
}

function validationResultToUpstream(validation) {
  return {
    layer: "AIOutputValidation",
    status: validation.status,
    scoreKind: "RISK",
    score: validation.riskScore,
    violations: validation.violations.map((v) => ({
      category: v.category,
      severity: v.severity,
      detail: v.detail,
      autoFixable: v.cleanable,
      fixed: validation.status === "CLEANED",
    })),
    recommendations: validation.recommendations,
    executionTime: validation.executionTime,
  };
}

function codeResultToUpstream(codeResult) {
  return {
    layer: "CodeSecurity",
    status: codeResult.status,
    scoreKind: "RISK",
    score: codeResult.riskScore,
    violations: codeResult.violations.map((v) => ({
      category: v.category,
      severity: v.severity,
      detail: v.detail,
      autoFixable: v.cleanable,
      fixed: codeResult.status === "CLEANED",
    })),
    recommendations: codeResult.recommendations,
    executionTime: codeResult.executionTime,
  };
}

function buildResultToUpstream(buildResult) {
  return {
    layer: "BuildSecurity",
    status: buildResult.status,
    scoreKind: "RISK",
    score: buildResult.riskScore,
    violations: buildResult.violations.map((v) => ({
      category: v.scanner,
      severity: v.severity,
      detail: v.message,
      autoFixable: v.autoFixable,
      fixed: v.autoFixed,
    })),
    recommendations: buildResult.recommendations,
    executionTime: `${buildResult.executionTime}ms`,
  };
}

function imageResultToUpstream(imageResult) {
  return {
    layer: "ImageSecurity",
    status: imageResult.status,
    scoreKind: "RISK",
    score: imageResult.riskScore,
    violations: imageResult.violations.map((v) => ({
      category: v.category,
      severity: severityBand(v.severity),
      detail: v.detail,
      autoFixable: v.cleanable,
      fixed: imageResult.status === "CLEANED",
    })),
    recommendations: imageResult.recommendations,
    executionTime: `${imageResult.executionTimeMs}ms`,
  };
}

const DEPLOYMENT_STATUS_TO_LAYER_STATUS = { READY: "PASS", FIXABLE: "CLEANED", NOT_READY: "BLOCKED" };

function deployResultToUpstream(deployResult) {
  return {
    layer: "DeploymentCompatibility",
    status: DEPLOYMENT_STATUS_TO_LAYER_STATUS[deployResult.status] || "BLOCKED",
    scoreKind: "READINESS",
    score: deployResult.readinessScore,
    violations: deployResult.violations.map((v) => ({
      category: v.category,
      severity: v.severity,
      detail: v.detail,
      autoFixable: v.fixable,
      // Le pipeline applique déjà la correction en place quand fixable=true
      // (voir EnvironmentVariableScanner/PortConfigurationScanner) — sauf si
      // le projet a fini NOT_READY, auquel cas aucune correction n'est retenue.
      fixed: v.fixable && deployResult.status !== "NOT_READY",
    })),
    recommendations: deployResult.recommendations,
    executionTime: deployResult.executionTime,
  };
}

function runtimeResultToUpstream(runtimeResult) {
  return {
    layer: "RuntimeSecurity",
    status: runtimeResult.status,
    scoreKind: "RISK",
    score: runtimeResult.riskScore,
    violations: runtimeResult.violations.map((v) => ({
      category: v.category,
      severity: v.severity,
      detail: v.detail,
      autoFixable: v.autoFixed,
      fixed: v.autoFixed,
    })),
    recommendations: runtimeResult.recommendations,
    executionTime: `${runtimeResult.executionTimeMs}ms`,
  };
}

/**
 * Agrège les résultats des couches réellement exécutées. Avec le projet
 * multi-fichiers assemblé, 7 des 7 couches gérées nativement par l'agrégateur
 * tournent désormais pour de vrai (seule infrastructure-assurance, hors
 * périmètre de l'agrégateur d'origine, reste non câblée).
 */
function buildAssessment({
  promptResult,
  validation,
  codeResult,
  buildResult,
  imageResult,
  deployResult,
  runtimeResult,
  projectId,
  projectType,
}) {
  const layerResults = [];
  if (promptResult) layerResults.push(promptResultToUpstream(promptResult));
  if (validation) layerResults.push(validationResultToUpstream(validation));
  if (codeResult) layerResults.push(codeResultToUpstream(codeResult));
  if (buildResult) layerResults.push(buildResultToUpstream(buildResult));
  if (imageResult) layerResults.push(imageResultToUpstream(imageResult));
  if (deployResult) layerResults.push(deployResultToUpstream(deployResult));
  if (runtimeResult) layerResults.push(runtimeResultToUpstream(runtimeResult));

  const assessment = securityAssessment.assess({
    layerResults,
    context: {
      projectId: projectId || "axora-generation",
      projectType: projectType || "landing-page",
      sector: "general",
    },
  });

  const ALL_WIRABLE_LAYERS = [
    "PromptSecurity",
    "AIOutputValidation",
    "CodeSecurity",
    "BuildSecurity",
    "ImageSecurity",
    "DeploymentCompatibility",
    "RuntimeSecurity",
  ];
  const evaluated = new Set(layerResults.map((l) => l.layer));

  return {
    ...assessment,
    layersEvaluated: layerResults.map((l) => l.layer),
    layersNotYetWired: ALL_WIRABLE_LAYERS.filter((l) => !evaluated.has(l)),
  };
}

module.exports = {
  checkPrompt,
  checkGeneratedHtml,
  checkAssembledProject,
  buildAssessment,
};
