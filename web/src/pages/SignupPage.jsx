import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setLoading(true);
    const { data, error } = await signUp(email, password);
    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    // Selon la config Supabase (confirmation email activée ou non), une
    // session peut être immédiatement disponible ou non.
    if (data?.session) {
      navigate("/app", { replace: true });
    } else {
      setNeedsConfirmation(true);
    }
  };

  if (needsConfirmation) {
    return (
      <div className="min-h-full w-full flex items-center justify-center bg-background text-on-surface px-4">
        <div className="bg-img-fixed" />
        <div className="relative z-10 glass-dark rounded-2xl p-8 border border-white/10 max-w-sm text-center">
          <span className="material-symbols-outlined text-primary text-4xl mb-3 block">mark_email_read</span>
          <h1 className="text-lg font-bold mb-2">Vérifie ta boîte mail</h1>
          <p className="text-sm text-on-surface-variant mb-6">
            Un email de confirmation a été envoyé à <span className="text-on-surface">{email}</span>. Clique
            sur le lien pour activer ton compte, puis connecte-toi.
          </p>
          <Link
            to="/login"
            className="inline-block bg-primary text-on-primary font-bold px-5 py-2.5 rounded-xl hover:shadow-[0_0_20px_rgba(178,197,255,0.5)] transition-all"
          >
            Aller à la connexion
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full w-full flex items-center justify-center bg-background text-on-surface px-4">
      <div className="bg-img-fixed" />
      <div className="relative z-10 w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-8">
          <span className="material-symbols-outlined text-primary text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>
            bolt
          </span>
          <span className="font-headline-sm text-lg font-bold text-primary">Axora AI</span>
        </div>

        <div className="glass-dark rounded-2xl p-8 border border-white/10">
          <h1 className="text-xl font-bold mb-1">Créer un compte</h1>
          <p className="text-sm text-on-surface-variant mb-6">Gratuit, aucune carte requise.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wide text-on-surface-variant block mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wide text-on-surface-variant block mb-1.5">
                Mot de passe
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
              <p className="text-[10px] text-on-surface-variant/60 mt-1">6 caractères minimum.</p>
            </div>

            {error && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-on-primary font-bold py-2.5 rounded-xl hover:shadow-[0_0_20px_rgba(178,197,255,0.5)] transition-all disabled:opacity-50"
            >
              {loading ? "Création..." : "Créer mon compte"}
            </button>
          </form>

          <p className="text-xs text-on-surface-variant text-center mt-6">
            Déjà un compte ?{" "}
            <Link to="/login" className="text-primary font-bold hover:underline">
              Se connecter
            </Link>
          </p>
        </div>

        <p className="text-center mt-4">
          <Link to="/" className="text-xs text-on-surface-variant/60 hover:text-on-surface-variant">
            ← Retour à l'accueil
          </Link>
        </p>
      </div>
    </div>
  );
}
