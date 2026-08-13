export default function Header({ onOpenMobileMenu }) {
  return (
    <header className="flex justify-between items-center w-full px-4 md:px-8 h-16 flex-shrink-0 bg-transparent border-b border-white/5 z-30">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden text-on-surface p-2 rounded-lg hover:bg-white/10"
        >
          <span className="material-symbols-outlined">menu</span>
        </button>

        <div className="relative group">
          <button className="glass px-4 py-2 rounded-xl flex items-center gap-3 text-sm font-bold hover:border-primary/50 transition-all">
            <span className="material-symbols-outlined text-primary text-xl">auto_awesome</span>
            Gemini 3.6 Flash
            <span className="material-symbols-outlined text-xs">keyboard_arrow_down</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <button className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors text-on-surface">
          <span className="material-symbols-outlined">notifications</span>
        </button>
        <button className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors text-on-surface">
          <span className="material-symbols-outlined">settings</span>
        </button>
      </div>
    </header>
  );
}
