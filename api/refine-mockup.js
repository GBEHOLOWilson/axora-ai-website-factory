// api/refine-mockup.js — POST /api/refine-mockup
//
// Modifie un site déjà généré, à partir d'une instruction en langage naturel
// ("Rends le hero plus professionnel", "Change la couleur principale en bleu
// nuit"). Repasse par exactement le même pipeline de sécurité que la
// génération initiale (voir _lib/pipeline.js) — une modification n'est pas
// moins scrutée qu'une première génération.

const { callGemini } = require("./_lib/gemini");
const { checkPrompt, buildAssessment } = require("./_lib/security");
const { runPostGenerationPipeline } = require("./_lib/pipeline");
const { buildRefineSystemInstruction } = require("./_lib/prompts");
const { checkRateLimit } = require("./_lib/rateLimit");
const { applyCors } = require("./_lib/cors");

const MAX_CURRENT_HTML_LENGTH = 60_000; // évite d'envoyer un HTML déraisonnablement gros à Gemini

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

  const { html: currentHtml, instruction, projectId } = req.body || {};
  if (!currentHtml || typeof currentHtml !== "string") {
    return res.status(400).json({ error: "html (site actuel) manquant ou invalide" });
  }
  if (!instruction || typeof instruction !== "string") {
    return res.status(400).json({ error: "instruction manquante ou invalide" });
  }
  if (currentHtml.length > MAX_CURRENT_HTML_LENGTH) {
    return res.status(400).json({ error: "Le site actuel est trop volumineux pour être modifié via cet endpoint." });
  }

  try {
    // 1) Prompt Security sur l'instruction de modification — même garde-fou
    //    que pour un prompt de génération initiale.
    const promptResult = await checkPrompt({
      prompt: instruction,
      projectId,
      projectType: "landing-page-edit",
      ipAddress: req.headers["x-forwarded-for"] || undefined,
    });

    if (promptResult.status === "BLOCKED") {
      return res.status(400).json({
        error: "Instruction bloquée par la couche Prompt Security.",
        reason: promptResult.securityReport,
        security: buildAssessment({ promptResult, projectId }),
      });
    }

    const effectiveInstruction = promptResult.status === "CLEANED" ? promptResult.cleanPrompt : instruction;

    // 2) Régénération ciblée
    let html = await callGemini({
      systemInstruction: buildRefineSystemInstruction(),
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Voici le HTML actuel du site :\n\`\`\`html\n${currentHtml}\n\`\`\`\n\nInstruction de modification : ${effectiveInstruction}`,
            },
          ],
        },
      ],
    });

    html = html.replace(/^```html\s*/i, "").replace(/```$/i, "").trim();

    if (!html.toLowerCase().includes("<!doctype")) {
      return res.status(502).json({ error: "Le modèle n'a pas renvoyé de HTML valide" });
    }

    // 3-10) Même pipeline de sécurité que la génération initiale
    const result = await runPostGenerationPipeline({
      html,
      promptResult,
      rawProjectName: instruction,
      projectId,
      projectType: "landing-page-edit",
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
    console.error("[refine-mockup]", err.message);
    if (err.isQuotaError) {
      return res.status(429).json({
        error: "Quota Gemini journalier atteint. Réessaie plus tard, ou configure une clé avec un quota plus élevé.",
      });
    }
    return res.status(500).json({ error: "Erreur serveur interne" });
  }
};
