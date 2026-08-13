import { useEffect, useRef } from "react";

export default function ChatMessages({ messages, isTyping, formatText }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages, isTyping]);

  return (
    <div className="w-full flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2 mb-4">
      {messages.length === 0 && (
        <div className="text-center space-y-2 my-auto py-8">
          <div className="relative w-32 h-32 mx-auto flex items-center justify-center mb-4">
            <div className="absolute inset-0 bg-primary/30 blur-[60px] rounded-full animate-pulse"></div>
            <span
              className="material-symbols-outlined text-primary text-6xl animate-float relative z-10"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              bolt
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">
            Bonjour. <br />
            <span className="text-primary/70">Quel projet souhaitez-vous concevoir aujourd'hui ?</span>
          </h2>
          <p className="text-xs sm:text-sm text-on-surface/70 max-w-md mx-auto">
            Posez vos questions ou décrivez votre idée pour démarrer la génération avec Google Stitch.
          </p>
        </div>
      )}

      {messages.map((msg, i) =>
        msg.role === "user" ? (
          <div key={i} className="flex justify-end mb-3">
            <div className="max-w-[80%] bg-primary text-on-primary font-medium text-sm px-4 py-2.5 rounded-2xl rounded-tr-xs shadow-lg">
              {msg.text}
            </div>
          </div>
        ) : (
          <div key={i} className="flex items-start gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center flex-shrink-0 text-primary">
              <span
                className="material-symbols-outlined text-sm"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                bolt
              </span>
            </div>
            <div
              className="max-w-[80%] glass-dark text-on-surface text-sm px-4 py-2.5 rounded-2xl rounded-tl-xs border border-white/10 leading-relaxed whitespace-pre-wrap"
              dangerouslySetInnerHTML={{ __html: formatText(msg.text) }}
            />
          </div>
        )
      )}

      {isTyping && (
        <div className="w-full max-w-2xl mb-2 flex items-center gap-2 text-xs text-primary/80 glass px-4 py-2 rounded-xl">
          <span className="material-symbols-outlined text-sm animate-spin">sync</span>
          <span>Axora AI analyse votre demande via Gemini...</span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
