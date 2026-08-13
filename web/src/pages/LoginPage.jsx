import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      setError(error.message === "Invalid login credentials" ? "Email ou mot de passe incorrect." : error.message);
      return;
    }
    navigate("/app", { replace: true });
  };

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
          <h1 className="text-xl font-bold mb-1">Connexion</h1>
          <p className="text-sm text-on-surface-variant mb-6">Accède à tes projets générés.</p>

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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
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
              {loading ? "Connexion..." : "Se connecter"}
            </button>
          </form>

          <p className="text-xs text-on-surface-variant text-center mt-6">
            Pas encore de compte ?{" "}
            <Link to="/signup" className="text-primary font-bold hover:underline">
              Créer un compte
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
