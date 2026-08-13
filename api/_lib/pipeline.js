// api/_lib/pipeline.js
//
// Pipeline post-génération partagé entre generate-mockup.js (première
// génération) et refine-mockup.js (modification ciblée d'un site existant) :
// AI Output Validation → Code Security → assemblage du projet → Build/Image/
// Deployment/Runtime Security → Security Assessment Report. Centralisé ici
// pour ne pas dupliquer cette logique entre les deux endpoints.

const { checkGeneratedHtml, checkAssembledProject, buildAssessment } = require("./security");
const { assembleProject } = require("./projectFiles");

async function runPostGenerationPipeline({ html, promptResult, rawProjectName, projectId, projectType }) {
  const { validation, codeResult } = await checkGeneratedHtml({ html, projectId, projectType });

  if (validation.status === "BLOCKED" || validation.status === "RETRY") {
    return {
      blocked: true,
      status: 502,
      payload: {
        error: "La sortie générée a été bloquée par la couche AI Output Validation.",
        reason: validation.securityReport,
        security: buildAssessment({ promptResult, validation, projectId }),
      },
    };
  }

  if (codeResult && codeResult.status === "BLOCKED") {
    return {
      blocked: true,
      status: 502,
      payload: {
        error: "Le fichier généré a été bloqué par la couche Code Security.",
        reason: codeResult.securityReport,
        security: buildAssessment({ promptResult, validation, codeResult, projectId }),
      },
    };
  }

  const finalHtml =
    codeResult && codeResult.sanitizedProject
      ? codeResult.sanitizedProject.files.find((f) => f.path === "index.html")?.content || html
      : (validation.sanitizedOutput && validation.sanitizedOutput.files?.[0]?.content) || html;

  const project = assembleProject({ html: finalHtml, rawProjectName });
  const { buildResult, imageResult, deployResult, runtimeResult } = await checkAssembledProject({
    project,
    projectId,
    projectType,
  });

  const security = buildAssessment({
    promptResult,
    validation,
    codeResult,
    buildResult,
    imageResult,
    deployResult,
    runtimeResult,
    projectId,
  });

  return { blocked: false, finalHtml, project, security };
}

module.exports = { runPostGenerationPipeline };
