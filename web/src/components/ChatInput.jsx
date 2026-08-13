import { useState, useEffect } from "react";

export default function ChatInput({ onSend, onGenerateMockup, mockupMode, onToggleMockupMode, prefill, prefillNonce }) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);

  // Pré-remplissage depuis un modèle (galerie "Modèles") — prefillNonce change
  // à chaque clic pour que l'effet se redéclenche même si le même modèle est
  // choisi deux fois de suite.
  // eslint-disable-next-line
  useEffect(() => {
    if (prefill) setValue(prefill);
  }, [prefillNonce]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value.trim()) return;
    if (mockupMode) {
      onGenerateMockup(value);
    } else {
      onSend(value);
    }
    setValue("");
  };

  return (
    <div className="w-full max-w-2xl px-4 pb-4 pt-1 flex-shrink-0 z-30">
      <div className="flex justify-center mb-2">
        <button
          type="button"
          onClick={onToggleMockupMode}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
            mockupMode
              ? "bg-primary/20 border-primary text-primary"
              : "bg-white/5 border-white/10 text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-sm">dashboard_customize</span>
          Mode Maquette {mockupMode ? "activé" : "désactivé"}
        </button>
      </div>
      <form
        onSubmit={handleSubmit}
        className="glass-dark p-2 rounded-2xl border border-white/20 shadow-2xl flex items-center gap-2 backdrop-blur-3xl transition-all"
        style={
          focused
            ? {
                borderColor: "rgba(178, 197, 255, 0.5)",
                boxShadow: "0 0 30px rgba(178, 197, 255, 0.2)",
                background: "rgba(11, 16, 35, 0.7)",
              }
            : {}
        }
      >
        <button
          type="button"
          className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors flex-shrink-0"
        >
          <span className="material-symbols-outlined text-xl">add_circle</span>
        </button>
        <button
          type="button"
          className="w-9 h-9 sm:w-10 sm:h-10 hidden sm:flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors flex-shrink-0"
        >
          <span className="material-symbols-outlined text-xl">image</span>
        </button>

        <div className="flex-1 relative min-w-0">
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoComplete="off"
            className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-on-surface font-body-md py-2 px-1 text-sm sm:text-base placeholder:text-white/30"
            placeholder={
              mockupMode
                ? "Ex: Un site vitrine pour une agence de voyage, avec hero et galerie..."
                : "Ex: Je veux un site vitrine moderne pour mon agence..."
            }
            type="text"
          />
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
            title="Recherche Web"
          >
            <span className="material-symbols-outlined text-xl">public</span>
          </button>
          <button
            type="button"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
            title="Mode Vocal"
          >
            <span className="material-symbols-outlined text-xl">mic</span>
          </button>
          <button
            type="submit"
            className="w-9 h-9 sm:w-10 sm:h-10 bg-primary text-on-primary rounded-xl flex items-center justify-center hover:shadow-[0_0_20px_rgba(178,197,255,0.6)] hover:scale-105 transition-all"
          >
            <span className="material-symbols-outlined text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
              send
            </span>
          </button>
        </div>
      </form>
      <p className="text-[9px] sm:text-[10px] text-center text-on-surface/40 mt-1.5 font-label-md tracking-wider uppercase">
        AXORA AI PEUT FOURNIR DES INFORMATIONS INEXACTES. VEUILLEZ VÉRIFIER LES SORTIES CRITIQUES.
      </p>
    </div>
  );
}
