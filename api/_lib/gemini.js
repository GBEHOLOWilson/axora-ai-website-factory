// api/_lib/gemini.js
//
// Client Gemini minimal, porté depuis l'ancien backend Express (app.zip),
// avec deux corrections de sécurité/fiabilité qui manquaient à l'original :
//   - timeout explicite (AbortController) : un appel Gemini qui traîne ne
//     bloque plus la fonction indéfiniment ;
//   - le modèle est lu depuis une variable d'env avec fallback documenté,
//     au lieu d'être une constante figée dans le code.

// gemini-3.6-flash est le modèle GA au 13/08/2026 (sorti le 21/07/2026).
// gemini-2.5-flash (l'ancien fallback envisagé) est en dépréciation, arrêt
// prévu le 16/10/2026 — ne pas l'utiliser comme valeur par défaut.
// Si ce modèle est à son tour retiré, ajuste simplement GEMINI_MODEL ou
// cette constante : https://ai.google.dev/gemini-api/docs/latest-model
const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";
// La génération d'une page HTML complète (Tailwind, plusieurs sections) a pris
// entre 15s et 55s+ en observation réelle (variabilité côté API Gemini). Le
// plan Vercel Hobby plafonne une fonction à 60s (maxDuration, voir
// vercel.json) — 58s laisse un minimum de marge pour renvoyer une réponse
// d'erreur propre plutôt qu'un timeout brutal de la plateforme.
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 58000);

function getApiKey() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error(
      "GEMINI_API_KEY manquant. Configure cette variable d'environnement (voir .env.example).",
    );
  }
  return key;
}

async function callGemini({ systemInstruction, contents, model }) {
  const apiKey = getApiKey();
  const usedModel = model || DEFAULT_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${usedModel}:generateContent`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const response = await fetch(`${url}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(systemInstruction && {
          systemInstruction: { parts: [{ text: systemInstruction }] },
        }),
        contents,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text();
      const error = new Error(`Gemini API error (${response.status}): ${errText}`);
      error.status = response.status;
      error.isQuotaError = response.status === 429;
      throw error;
    }

    const data = await response.json();
    const text =
      data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    return text;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(`Gemini API timeout après ${GEMINI_TIMEOUT_MS}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { callGemini, DEFAULT_MODEL };
