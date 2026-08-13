// Sidebar.jsx
//
// "Modèles" et "Explorer" sont désormais fonctionnels : ils pilotent la vue
// affichée dans AppPage (voir prop `view`/`onNavigate`) plutôt que d'être des
// liens morts. "Modèles" = galerie de prompts pré-écrits (pas des sites déjà
// générés). "Explorer" = navigateur de l'historique réel de l'utilisateur
// (pas une galerie publique — aucun mécanisme de partage entre utilisateurs
// n'existe à ce stade).

import { useAuth } from "../context/AuthContext";

const navItems = [
  { id: "chat", icon: "home", label: "Accueil" },
  { id: "templates", icon: "dashboard_customize", label: "Modèles" },
  { id: "explorer", icon: "explore", label: "Explorer" },
];

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "à l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return `il y a ${days} j`;
}

export default function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  view = "chat",
  onNavigate,
  history = [],
  historyLoading = false,
  onSelectHistory,
}) {
  const { user, signOut } = useAuth();

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`flex flex-col py-6 h-full w-[280px] background-transparent backdrop-blur-sm border-r border-white/10 z-50 flex-shrink-0 transition-all duration-300 absolute md:relative ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        } ${collapsed ? "collapsed" : ""}`}
      >
        <div className="px-6 mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 overflow-hidden">
            <span
              className="material-symbols-outlined text-primary text-3xl flex-shrink-0"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              bolt
            </span>
            <h1 className="font-headline-sm text-headline-sm font-bold text-primary dark:text-primary-fixed drop-shadow-md hide-on-collapse whitespace-nowrap">
              Axora AI
            </h1>
          </div>
          <button
            onClick={onToggleCollapse}
            className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg hover:bg-white/10 transition-colors flex items-center justify-center"
          >
            <span className="material-symbols-outlined">
              {collapsed ? "chevron_right" : "chevron_left"}
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto custom-scrollbar px-2 space-y-1">
          {navItems.map((item) => (
            <a
              key={item.id}
              href="#"
              title={item.label}
              onClick={(e) => {
                e.preventDefault();
                onNavigate && onNavigate(item.id);
                onCloseMobile && onCloseMobile();
              }}
              className={`flex items-center gap-3 px-4 py-2 rounded-lg center-on-collapse transition-colors ${
                view === item.id
                  ? "bg-primary/20 backdrop-blur-sm border-l-2 border-primary text-primary font-bold rounded-r-lg"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-white/5"
              }`}
            >
              <span className="material-symbols-outlined flex-shrink-0">{item.icon}</span>
              <span className="hide-on-collapse whitespace-nowrap">{item.label}</span>
            </a>
          ))}

          <div className="mt-6 px-4 hide-on-collapse">
            <h3 className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-3 opacity-80">
              Historique
            </h3>
            {historyLoading ? (
              <p className="text-[11px] text-on-surface-variant/50">Chargement...</p>
            ) : history.length === 0 ? (
              <p className="text-[11px] text-on-surface-variant/50 leading-relaxed">
                Aucune génération pour l'instant.
              </p>
            ) : (
              <div className="space-y-1">
                {history.slice(0, 8).map((entry) => (
                  <button
                    key={entry.id}
                    onClick={() => onSelectHistory && onSelectHistory(entry)}
                    title={entry.prompt}
                    className="w-full text-left group cursor-pointer p-1.5 rounded-lg hover:bg-white/10 transition-all flex items-start gap-2"
                  >
                    <span className="material-symbols-outlined text-sm text-primary/80 mt-0.5 flex-shrink-0">
                      web
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs truncate text-on-surface group-hover:text-primary transition-colors">
                        {entry.prompt}
                      </span>
                      <span className="block text-[10px] text-on-surface-variant/40">
                        {timeAgo(entry.created_at)}
                      </span>
                    </span>
                  </button>
                ))}
                {history.length > 8 && (
                  <button
                    onClick={() => onNavigate && onNavigate("explorer")}
                    className="w-full text-left text-[11px] text-primary/80 hover:text-primary px-1.5 py-1"
                  >
                    Voir tout ({history.length}) →
                  </button>
                )}
              </div>
            )}
          </div>
        </nav>

        <div className="mt-auto px-4 pt-4 border-t border-white/10">
          <div className="glass-dark rounded-2xl p-2.5 flex items-center gap-3 border border-white/10 user-card-container">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-primary-container/20 flex-shrink-0 border border-white/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-on-surface-variant text-lg">person</span>
            </div>
            <div className="flex-1 min-w-0 user-card-content">
              <p className="text-xs font-bold text-on-surface truncate">{user?.email || "..."}</p>
              <p className="text-[9px] text-on-surface-variant/60 uppercase tracking-tighter">Connecté</p>
            </div>
            <button
              onClick={signOut}
              title="Se déconnecter"
              className="text-on-surface-variant hover:text-red-400 transition-colors user-card-content"
            >
              <span className="material-symbols-outlined text-base">logout</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
