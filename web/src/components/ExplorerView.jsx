import { useState, useMemo } from "react";

const VERDICT_DOT = {
  GO: "bg-emerald-400",
  GO_WITH_WARNINGS: "bg-amber-400",
  NO_GO: "bg-red-400",
};

/**
 * Explorer = navigateur de l'historique complet de l'utilisateur (pas une
 * galerie publique — il n'existe aucun mécanisme de partage entre
 * utilisateurs à ce stade, donc rien n'est inventé ici : uniquement les
 * générations réellement stockées pour ce compte, voir supabase/migrations).
 */
export default function ExplorerView({ history, historyLoading, onSelectHistory }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim()) return history;
    const q = query.toLowerCase();
    return history.filter((h) => h.prompt.toLowerCase().includes(q));
  }, [history, query]);

  return (
    <div className="flex-1 w-full max-w-4xl px-4 md:px-8 py-8 overflow-y-auto custom-scrollbar">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-on-surface mb-1">Explorer</h2>
        <p className="text-sm text-on-surface-variant">Toutes tes générations passées.</p>
      </div>

      <div className="relative mb-4">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm">
          search
        </span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher dans tes générations..."
          className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50"
        />
      </div>

      {historyLoading ? (
        <p className="text-sm text-on-surface-variant">Chargement...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <span className="material-symbols-outlined text-4xl text-on-surface-variant/40 mb-2 block">
            history
          </span>
          <p className="text-sm text-on-surface-variant">
            {history.length === 0 ? "Aucune génération pour l'instant." : "Aucun résultat pour cette recherche."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((entry) => {
            const verdict = entry.security_report?.verdict;
            return (
              <button
                key={entry.id}
                onClick={() => onSelectHistory(entry)}
                className="text-left glass-dark border border-white/10 rounded-2xl p-4 hover:border-primary/50 hover:bg-white/5 transition-all"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="material-symbols-outlined text-primary text-lg flex-shrink-0">web</span>
                  {verdict && (
                    <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-on-surface-variant flex-shrink-0">
                      <span className={`w-1.5 h-1.5 rounded-full ${VERDICT_DOT[verdict] || "bg-white/40"}`} />
                      {verdict}
                    </span>
                  )}
                </div>
                <p className="text-sm text-on-surface line-clamp-2 mb-1">{entry.prompt}</p>
                <p className="text-[11px] text-on-surface-variant/60">
                  {new Date(entry.created_at).toLocaleString("fr-FR")}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
