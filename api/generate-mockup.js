// api/generate-mockup.js — POST /api/generate-mockup
//
// Pipeline réel (pas simulé), 7 couches du Security Engine branchées :
//   1. Rate limit (best-effort, voir _lib/rateLimit.js)
//   2. Prompt Security (ALLOW / CLEANED / BLOCK) avant tout appel à Gemini
//   3. Génération Gemini (HTML seul, structuré en sections data-section —
//      voir _lib/prompts.js)
//   4-10. AI Output Validation, Code Security, assemblage du projet, Build/Image/
//      Deployment/Runtime Security — voir _lib/pipeline.js (partagé avec
//      refine-mockup.js pour les modifications post-génération)
//   11. Security Assessment Report (score + verdict) agrège tout ce qui précède.
//
// Le HTML n'est renvoyé au frontend QUE s'il a survécu aux étapes 4 et 5.

const { callGemini } = require("./_lib/gemini");
const { checkPrompt, buildAssessment } = require("./_lib/security");
const { runPostGenerationPipeline } = require("./_lib/pipeline");
const { GENERATE_SYSTEM_INSTRUCTION } = require("./_lib/prompts");
const { checkRateLimit } = require("./_lib/rateLimit");
const { applyCors } = require("./_lib/cors");

module.exports = async (req, res) => {
  applyCors(req, res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  const { limited } = checkRateLimit(req);
  if (limited) {
    return res.status(429).json({ error: "Trop de requêtes, réessaie dans une minute." });
  }

  const { prompt, projectId } = req.body || {};
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "prompt manquant ou invalide" });
  }

  try {
    // 1) Prompt Security — avant tout appel au modèle
    const promptResult = await checkPrompt({
      prompt,
      projectId,
      projectType: "landing-page",
      ipAddress: req.headers["x-forwarded-for"] || undefined,
    });

    if (promptResult.status === "BLOCKED") {
      return res.status(400).json({
        error: "Requête bloquée par la couche Prompt Security.",
        reason: promptResult.securityReport,
        security: buildAssessment({ promptResult, projectId }),
      });
    }

    const effectivePrompt = promptResult.status === "CLEANED" ? promptResult.cleanPrompt : prompt;

    // 2) Génération (HTML uniquement)
    let html = await callGemini({
      systemInstruction: GENERATE_SYSTEM_INSTRUCTION,
      contents: [{ role: "user", parts: [{ text: effectivePrompt }] }],
    });

    html = html.replace(/^```html\s*/i, "").replace(/```$/i, "").trim();

    if (!html.toLowerCase().includes("<!doctype")) {
      return res.status(502).json({ error: "Le modèle n'a pas renvoyé de HTML valide" });
    }

    // 3-10) Validation, sécurité, assemblage du projet
    const result = await runPostGenerationPipeline({
      html,
      promptResult,
      rawProjectName: prompt,
      projectId,
      projectType: "landing-page",
    });

    if (result.blocked) {
      return res.status(result.status).json(result.payload);
    }

    return res.status(200).json({
      html: result.finalHtml,
      project: { slug: result.project.slug, files: result.project.files },
      security: result.security,
    });
  } catch (err) {
    console.error("[generate-mockup]", err.message);
    if (err.isQuotaError) {
      return res.status(429).json({
        error: "Quota Gemini journalier atteint. Réessaie plus tard, ou configure une clé avec un quota plus élevé.",
      });
    }
    return res.status(500).json({ error: "Erreur serveur interne" });
  }
};
