import { Link } from "react-router-dom";

const FEATURES = [
  {
    icon: "bolt",
    title: "Génération instantanée",
    desc: "Décris ton site en langage naturel, obtiens une maquette complète en quelques secondes.",
  },
  {
    icon: "shield_lock",
    title: "Sécurité intégrée",
    desc: "7 couches de sécurité réellement exécutées à chaque génération — prompt, code, build, image, déploiement, runtime.",
  },
  {
    icon: "folder_zip",
    title: "Projet déployable",
    desc: "HTML, serveur Fastify, Dockerfile — télécharge un projet prêt à déployer, pas juste une maquette jetable.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-full w-full overflow-y-auto bg-background text-on-surface">
      <div className="bg-img-fixed" />

      <div className="relative z-10">
        <header className="flex items-center justify-between px-6 md:px-12 py-6 max-w-6xl mx-auto">
          <div className="flex items-center gap-2">
            <span
              className="material-symbols-outlined text-primary text-2xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              bolt
            </span>
            <span className="font-headline-sm text-lg font-bold text-primary">Axora AI</span>
          </div>
          <nav className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors px-3 py-2"
            >
              Se connecter
            </Link>
            <Link
              to="/signup"
              className="text-sm font-bold bg-primary text-on-primary px-4 py-2 rounded-xl hover:shadow-[0_0_20px_rgba(178,197,255,0.5)] transition-all"
            >
              Créer un compte
            </Link>
          </nav>
        </header>

        <main className="max-w-4xl mx-auto px-6 md:px-12 py-16 md:py-24 text-center">
          <span className="inline-block text-[11px] uppercase tracking-widest font-bold text-primary bg-primary/10 border border-primary/30 rounded-full px-3 py-1 mb-6">
            AI Website Factory — EPITNET 2026
          </span>
          <h1 className="font-headline-md text-4xl md:text-5xl font-bold leading-tight mb-6">
            Décris ton site.
            <br />
            <span className="text-primary">L'IA le construit — de façon sécurisée.</span>
          </h1>
          <p className="text-on-surface-variant text-base md:text-lg max-w-2xl mx-auto mb-10">
            Génère un site vitrine complet à partir d'une simple description, avec un vrai pipeline de
            sécurité entre le modèle et le résultat final : pas de simulation, chaque score est calculé sur
            le projet réellement produit.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link
              to="/signup"
              className="bg-primary text-on-primary font-bold px-6 py-3 rounded-xl hover:shadow-[0_0_30px_rgba(178,197,255,0.5)] hover:scale-105 transition-all"
            >
              Commencer gratuitement
            </Link>
            <Link
              to="/login"
              className="border border-white/20 text-on-surface font-medium px-6 py-3 rounded-xl hover:bg-white/5 transition-all"
            >
              J'ai déjà un compte
            </Link>
          </div>
        </main>

        <section className="max-w-5xl mx-auto px-6 md:px-12 pb-24 grid md:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="glass-dark rounded-2xl p-6 border border-white/10">
              <span className="material-symbols-outlined text-primary text-3xl mb-3 block">{f.icon}</span>
              <h3 className="font-bold text-on-surface mb-2">{f.title}</h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </section>

        <footer className="border-t border-white/10 py-8 text-center text-xs text-on-surface-variant/60">
          Axora AI — ITNET Technologies × EPITECH Afrique
        </footer>
      </div>
    </div>
  );
}
