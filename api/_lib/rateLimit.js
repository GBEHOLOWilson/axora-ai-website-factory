// api/_lib/rateLimit.js
//
// Rate limiting "best effort" en mémoire, par IP.
//
// LIMITE HONNÊTE À CONNAÎTRE : les fonctions serverless Vercel ne
// partagent pas de mémoire entre instances/régions, et une instance à
// froid repart de zéro. Ce limiteur bloque donc les abus rapides sur une
// même instance chaude, mais n'est PAS une protection distribuée fiable
// contre un abus soutenu. Pour une vraie protection en production, brancher
// un store partagé (Upstash Redis, Vercel KV, etc.) — hors scope du délai
// d'aujourd'hui, documenté ici plutôt que simulé.

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;

/** @type {Map<string, { count: number, windowStart: number }>} */
const hits = new Map();

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length > 0) {
    return fwd.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

/** Retourne { limited: boolean, remaining: number } */
function checkRateLimit(req) {
  const ip = getClientIp(req);
  const now = Date.now();
  const entry = hits.get(ip);

  if (!entry || now - entry.windowStart > WINDOW_MS) {
    hits.set(ip, { count: 1, windowStart: now });
    return { limited: false, remaining: MAX_REQUESTS_PER_WINDOW - 1 };
  }

  entry.count += 1;
  if (entry.count > MAX_REQUESTS_PER_WINDOW) {
    return { limited: true, remaining: 0 };
  }
  return { limited: false, remaining: MAX_REQUESTS_PER_WINDOW - entry.count };
}

module.exports = { checkRateLimit };
