import { useState, useEffect, useMemo } from "react";
import JSZip from "jszip";
import { parseSections } from "../lib/parseSections";

const VERDICT_STYLE = {
  GO: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  GO_WITH_WARNINGS: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  NO_GO: "bg-red-500/20 text-red-300 border-red-500/40",
};

/**
 * Affiche le verdict réel renvoyé par SecurityAssessmentService (packages/security-assessment).
 * "X/7 couches câblées" reflète les couches qui ont réellement tourné pour cette génération
 * (voir api/_lib/security.js) — ne jamais laisser croire à un score sur 7 couches si moins ont
 * réellement tourné (ex: si Prompt Security bloque avant même d'atteindre les couches 4-7).
 */
function SecurityBadge({ security }) {
  if (!security) return null;
  const style = VERDICT_STYLE[security.verdict] || "bg-white/10 text-on-surface-variant border-white/20";
  const layers = security.layersEvaluated || [];
  const notWired = security.layersNotYetWired || [];
  return (
    <div
      className={`mx-3 mt-2 px-3 py-2 rounded-lg border text-[11px] ${style}`}
      title={`Couches évaluées : ${layers.join(", ") || "aucune"}.${
        notWired.length ? ` Non câblées : ${notWired.join(", ")}` : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold uppercase tracking-wide">Security: {security.verdict}</span>
        <span>{security.globalRiskScore}/100 (risque)</span>
      </div>
      <p className="opacity-70 mt-0.5">
        {layers.length}/7 couches câblées ({layers.join(", ") || "—"})
      </p>
    </div>
  );
}

/**
 * Checklist de validation par section (Accueil/À propos/Services/Contact...) — demandée pour que
 * l'utilisateur confirme explicitement chaque partie du site avant de le considérer terminé.
 * L'état "validé" est purement une aide de revue côté utilisateur (aucune section n'est bloquée
 * ou masquée) : rien côté serveur ne dépend de ces cases, il n'y a pas encore d'étape de
 * publication à gater dessus.
 */
function SectionChecklist({ html }) {
  const sections = useMemo(() => parseSections(html), [html]);
  const [validated, setValidated] = useState(() => new Set());

  useEffect(() => {
    setValidated(new Set());
  }, [html]);

  if (sections.length === 0) return null;

  const toggle = (id) => {
    setValidated((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allValidated = validated.size === sections.length;

  return (
    <div className="mx-3 mt-2 p-3 rounded-lg border border-white/10 bg-white/5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">
          Validation des sections
        </span>
        <span className={`text-[10px] font-bold ${allValidated ? "text-emerald-400" : "text-on-surface-variant"}`}>
          {validated.size}/{sections.length}
        </span>
      </div>
      <div className="space-y-1.5">
        {sections.map((s) => (
          <label
            key={s.id}
            className="flex items-center gap-2 text-xs text-on-surface cursor-pointer group"
          >
            <input
              type="checkbox"
              checked={validated.has(s.id)}
              onChange={() => toggle(s.id)}
              className="accent-primary w-3.5 h-3.5 rounded"
            />
            <span className={validated.has(s.id) ? "line-through text-on-surface-variant/60" : "group-hover:text-primary"}>
              {s.label}
            </span>
          </label>
        ))}
      </div>
      {allValidated && (
        <p className="text-[10px] text-emerald-400 mt-2 flex items-center gap-1">
          <span className="material-symbols-outlined text-xs">check_circle</span>
          Toutes les sections sont validées.
        </p>
      )}
    </div>
  );
}

export default function MockupPreview({ html, project, isGenerating, onClose, security, onRefine }) {
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [refineText, setRefineText] = useState("");

  const handleCopy = async () => {
    if (!html) return;
    await navigator.clipboard.writeText(html);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadHtml = () => {
    if (!html) return;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "maquette.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadProject = async () => {
    if (!project || !project.files) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      for (const file of project.files) {
        zip.file(file.path, file.content);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project.slug || "axora-site"}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setZipping(false);
    }
  };

  const handleRefineSubmit = (e) => {
    e.preventDefault();
    if (!refineText.trim() || !onRefine) return;
    onRefine(refineText);
    setRefineText("");
  };

  return (
    <div className="flex flex-col h-full w-full glass-dark border-l border-white/10">
      <div className="flex items-center justify-between px-4 h-14 border-b border-white/10 flex-shrink-0">
        <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
          <span className="material-symbols-outlined text-primary text-lg">web</span>
          Maquette générée
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleCopy}
            disabled={!html}
            title="Copier le code HTML"
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-on-surface-variant hover:text-primary transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <span className="material-symbols-outlined text-lg">
              {copied ? "check" : "content_copy"}
            </span>
          </button>
          <button
            onClick={handleDownloadHtml}
            disabled={!html}
            title="Télécharger le HTML seul"
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-on-surface-variant hover:text-primary transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <span className="material-symbols-outlined text-lg">download</span>
          </button>
          <button
            onClick={handleDownloadProject}
            disabled={!project || zipping}
            title="Télécharger le projet complet (HTML + serveur Fastify + Dockerfile)"
            className="h-8 px-2.5 flex items-center gap-1.5 rounded-lg hover:bg-white/10 text-on-surface-variant hover:text-primary transition-colors disabled:opacity-30 disabled:hover:bg-transparent text-[10px] font-bold uppercase tracking-wide border border-white/10"
          >
            <span className="material-symbols-outlined text-base">
              {zipping ? "sync" : "folder_zip"}
            </span>
            Projet complet
          </button>
          {onClose && (
            <button
              onClick={onClose}
              title="Fermer le panneau"
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-on-surface-variant hover:text-on-surface transition-colors md:hidden"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          )}
        </div>
      </div>

      {html && (
        <div className="pb-2">
          <SecurityBadge security={security} />
          <SectionChecklist html={html} />
        </div>
      )}

      <div className="flex-1 min-h-0 bg-white relative">
        {isGenerating && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface/95 text-on-surface z-10">
            <span className="material-symbols-outlined text-primary text-3xl animate-spin">sync</span>
            <p className="text-sm text-on-surface-variant">Génération en cours...</p>
          </div>
        )}
        {!isGenerating && !html && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-on-surface-variant bg-surface">
            <span className="material-symbols-outlined text-4xl opacity-40">dashboard_customize</span>
            <p className="text-sm text-center max-w-xs opacity-60">
              Active le mode "Maquette" et décris le site que tu veux générer.
            </p>
          </div>
        )}
        {html && (
          <iframe
            title="Aperçu de la maquette"
            srcDoc={html}
            className="w-full h-full border-0"
            sandbox="allow-scripts"
          />
        )}
      </div>

      {html && onRefine && (
        <form
          onSubmit={handleRefineSubmit}
          className="flex-shrink-0 border-t border-white/10 p-3 flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-primary text-lg flex-shrink-0">auto_fix_high</span>
          <input
            type="text"
            value={refineText}
            onChange={(e) => setRefineText(e.target.value)}
            disabled={isGenerating}
            placeholder='Ex: "Rends le hero plus professionnel", "Change la couleur en bleu nuit"...'
            className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary/50 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isGenerating || !refineText.trim()}
            className="w-8 h-8 flex-shrink-0 bg-primary text-on-primary rounded-lg flex items-center justify-center hover:shadow-[0_0_15px_rgba(178,197,255,0.5)] transition-all disabled:opacity-30"
            title="Demander la modification à l'IA"
          >
            <span className="material-symbols-outlined text-base">send</span>
          </button>
        </form>
      )}
    </div>
  );
}
