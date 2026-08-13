// api/_lib/cors.js
//
// Correctif du bug d'origine (CORS grand ouvert, `cors()` sans config dans
// l'ancien server.js). Par défaut : même origine uniquement (le frontend est
// servi par le même projet Vercel, donc aucun header CORS n'est nécessaire
// pour l'usage normal). ALLOWED_ORIGIN permet d'autoriser explicitement une
// origine supplémentaire (ex: développement local du frontend sur un port
// différent du backend).

function applyCors(req, res) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN;
  const origin = req.headers.origin;

  if (allowedOrigin && origin === allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

module.exports = { applyCors };
