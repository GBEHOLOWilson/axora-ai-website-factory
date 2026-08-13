import { TEMPLATES } from "../lib/templates";

/**
 * Galerie de modèles = prompts pré-écrits par catégorie métier, pas des sites
 * déjà générés. Choisir un modèle pré-remplit la description et bascule vers
 * le chat — la génération reste un vrai appel au pipeline habituel, rien
 * n'est simulé ou pré-calculé.
 */
export default function TemplatesGallery({ onUseTemplate }) {
  return (
    <div className="flex-1 w-full max-w-4xl px-4 md:px-8 py-8 overflow-y-auto custom-scrollbar">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-on-surface mb-1">Modèles</h2>
        <p className="text-sm text-on-surface-variant">
          Choisis un point de départ — la description est pré-remplie, tu peux l'ajuster avant de générer.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => onUseTemplate(t.prompt)}
            className="text-left glass-dark border border-white/10 rounded-2xl p-4 hover:border-primary/50 hover:bg-white/5 transition-all group"
          >
            <div className="flex items-center gap-3 mb-2">
              <span className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-primary text-lg">{t.icon}</span>
              </span>
              <span className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors">
                {t.title}
              </span>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">{t.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
