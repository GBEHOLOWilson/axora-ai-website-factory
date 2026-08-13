import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import ChatMessages from "../components/ChatMessages";
import ChatInput from "../components/ChatInput";
import MockupPreview from "../components/MockupPreview";
import TemplatesGallery from "../components/TemplatesGallery";
import ExplorerView from "../components/ExplorerView";
import { useChat } from "../hooks/useChat";

export default function AppPage() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mockupMode, setMockupMode] = useState(false);
  const [showPreviewMobile, setShowPreviewMobile] = useState(false);
  const [view, setView] = useState("chat"); // 'chat' | 'templates' | 'explorer'
  const [prefill, setPrefill] = useState("");
  const [prefillNonce, setPrefillNonce] = useState(0);
  const {
    messages,
    isTyping,
    sendMessage,
    formatText,
    mockupHtml,
    project,
    isGenerating,
    generateMockup,
    refineMockup,
    security,
    history,
    historyLoading,
    loadFromHistory,
  } = useChat();

  const handleGenerateMockup = (prompt) => {
    setShowPreviewMobile(true);
    generateMockup(prompt);
  };

  const handleSelectHistory = (entry) => {
    setView("chat");
    setMockupMode(true);
    setShowPreviewMobile(true);
    loadFromHistory(entry);
  };

  const handleUseTemplate = (templatePrompt) => {
    setView("chat");
    setMockupMode(true);
    setPrefill(templatePrompt);
    setPrefillNonce((n) => n + 1);
  };

  const handleToggleCollapse = () => {
    if (window.innerWidth < 768) {
      setMobileOpen(false);
    } else {
      setCollapsed((c) => !c);
    }
  };

  return (
    <div className="flex h-full w-full font-body-md text-body-md overflow-hidden relative">
      <div className="bg-img-fixed" />

      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={handleToggleCollapse}
        onCloseMobile={() => setMobileOpen(false)}
        view={view}
        onNavigate={setView}
        history={history}
        historyLoading={historyLoading}
        onSelectHistory={handleSelectHistory}
      />

      <div className="relative z-10 flex-1 h-full flex overflow-hidden">
        {/* Colonne principale */}
        <main
          className={`relative h-full flex flex-col items-center overflow-hidden justify-between transition-all ${
            mockupMode && view === "chat" ? "w-full md:w-1/2" : "w-full"
          } ${showPreviewMobile && mockupMode && view === "chat" ? "hidden md:flex" : "flex"}`}
        >
          <Header onOpenMobileMenu={() => setMobileOpen(true)} />

          {view === "templates" && <TemplatesGallery onUseTemplate={handleUseTemplate} />}

          {view === "explorer" && (
            <ExplorerView
              history={history}
              historyLoading={historyLoading}
              onSelectHistory={handleSelectHistory}
            />
          )}

          {view === "chat" && (
            <>
              <div
                id="mainContent"
                className="flex-1 w-full max-w-4xl px-4 md:px-8 py-4 flex flex-col items-center justify-between min-h-0 overflow-hidden"
              >
                <ChatMessages messages={messages} isTyping={isTyping} formatText={formatText} />
              </div>

              {mockupMode && mockupHtml && !showPreviewMobile && (
                <button
                  onClick={() => setShowPreviewMobile(true)}
                  className="md:hidden fixed bottom-24 right-4 z-40 bg-primary text-on-primary rounded-full px-4 py-2 text-xs font-bold shadow-lg flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm">visibility</span>
                  Voir la maquette
                </button>
              )}

              <ChatInput
                onSend={sendMessage}
                onGenerateMockup={handleGenerateMockup}
                mockupMode={mockupMode}
                onToggleMockupMode={() => setMockupMode((m) => !m)}
                prefill={prefill}
                prefillNonce={prefillNonce}
              />
            </>
          )}
        </main>

        {/* Colonne Preview (uniquement en mode Maquette + vue chat) */}
        {mockupMode && view === "chat" && (
          <div
            className={`h-full w-full md:w-1/2 flex-shrink-0 ${
              showPreviewMobile ? "flex" : "hidden md:flex"
            }`}
          >
            <MockupPreview
              html={mockupHtml}
              project={project}
              isGenerating={isGenerating}
              onClose={() => setShowPreviewMobile(false)}
              security={security}
              onRefine={refineMockup}
            />
          </div>
        )}
      </div>
    </div>
  );
}
