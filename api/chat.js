// api/chat.js — POST /api/chat
//
// Chat simple, gatté par Prompt Security avant l'appel au modèle (protège le
// point d'entrée, cohérent avec generate-mockup.js). Pas d'AI Output
// Validation / Code Security ici : la sortie est du texte conversationnel,
// pas un fichier de projet — ces couches n'ont pas de sens sur ce type de
// sortie (voir README, section Sécurité).

const { callGemini } = require("./_lib/gemini");
const { checkPrompt } = require("./_lib/security");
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

  const { userMessage, history = [], projectId } = req.body || {};
  if (!userMessage || typeof userMessage !== "string") {
    return res.status(400).json({ error: "userMessage manquant ou invalide" });
  }
  if (!Array.isArray(history) || history.length > 40) {
    return res.status(400).json({ error: "historique invalide ou trop long" });
  }

  try {
    const promptResult = await checkPrompt({
      prompt: userMessage,
      projectId,
      projectType: "chat",
      ipAddress: req.headers["x-forwarded-for"] || undefined,
    });

    if (promptResult.status === "BLOCKED") {
      return res.status(400).json({
        error: "Message bloqué par la couche Prompt Security.",
        reason: promptResult.securityReport,
      });
    }

    const effectiveMessage = promptResult.status === "CLEANED" ? promptResult.cleanPrompt : userMessage;

    const contents = [
      ...history.map((m) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.content || "") }],
      })),
      { role: "user", parts: [{ text: effectiveMessage }] },
    ];

    const reply = await callGemini({
      systemInstruction: "Tu es Axora AI, un assistant utile et concis qui répond en français.",
      contents,
    });

    return res.status(200).json({ reply: reply || "(réponse vide)" });
  } catch (err) {
    console.error("[chat]", err.message);
    if (err.isQuotaError) {
      return res.status(429).json({
        error: "Quota Gemini journalier atteint. Réessaie plus tard, ou configure une clé avec un quota plus élevé.",
      });
    }
    return res.status(500).json({ error: "Erreur serveur interne" });
  }
};
