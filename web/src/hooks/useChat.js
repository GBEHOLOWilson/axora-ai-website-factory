import { useState, useRef, useCallback, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

// URLs relatives par défaut : le frontend et l'API sont servis par le même
// projet Vercel (même origine), donc pas besoin de CORS en usage normal.
// Les variables d'env permettent de pointer ailleurs en développement.
const API_URL = process.env.REACT_APP_API_URL || "/api/chat";
const MOCKUP_API_URL = process.env.REACT_APP_MOCKUP_API_URL || "/api/generate-mockup";
const REFINE_API_URL = process.env.REACT_APP_REFINE_API_URL || "/api/refine-mockup";

function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatText(text) {
  return escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>");
}

export function useChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]); // { role: 'user' | 'ai', text }
  const [isTyping, setIsTyping] = useState(false);
  const [mockupHtml, setMockupHtml] = useState(null);
  const [project, setProject] = useState(null); // { slug, files } — projet complet pour téléchargement
  const [isGenerating, setIsGenerating] = useState(false);
  const [security, setSecurity] = useState(null); // dernier rapport Security Assessment reçu
  const [history, setHistory] = useState([]); // générations passées de l'utilisateur (Supabase)
  const [historyLoading, setHistoryLoading] = useState(false);
  const historyRef = useRef([]); // historique de chat envoyé au backend (role/content)

  const refreshHistory = useCallback(async () => {
    if (!user) return;
    setHistoryLoading(true);
    const { data, error } = await supabase
      .from("generations")
      .select("id, prompt, slug, html, project_files, security_report, created_at")
      .order("created_at", { ascending: false })
      .limit(30);
    setHistoryLoading(false);
    if (error) {
      console.error("[history] fetch failed:", error.message);
      return;
    }
    setHistory(data || []);
  }, [user]);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  const saveGeneration = useCallback(
    async ({ prompt, slug, html, projectFiles, securityReport }) => {
      if (!user) return;
      const { error } = await supabase.from("generations").insert({
        user_id: user.id,
        prompt,
        slug,
        html,
        project_files: projectFiles,
        security_report: securityReport,
      });
      if (error) {
        console.error("[history] save failed:", error.message);
        return;
      }
      refreshHistory();
    },
    [user, refreshHistory],
  );

  /** Recharge une génération passée dans le panneau de preview, sans nouvel appel Gemini. */
  const loadFromHistory = useCallback((entry) => {
    setMockupHtml(entry.html);
    setProject({ slug: entry.slug, files: entry.project_files });
    setSecurity(entry.security_report);
    setMessages((prev) => [
      ...prev,
      { role: "ai", text: `📂 Génération du ${new Date(entry.created_at).toLocaleString("fr-FR")} rechargée.` },
    ]);
  }, []);

  const generateMockup = useCallback(
    async (prompt) => {
      if (!prompt.trim()) return;

      setMessages((prev) => [...prev, { role: "user", text: prompt }]);
      setIsGenerating(true);

      try {
        const response = await fetch(MOCKUP_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, projectId: user?.id || "web-session" }),
        });

        const data = await response.json();
        setIsGenerating(false);

        if (data.security) setSecurity(data.security);

        if (!response.ok || data.error) {
          const reasonSummary = data.reason?.recommendations?.[0];
          setMessages((prev) => [
            ...prev,
            {
              role: "ai",
              text:
                "⚠️ " +
                (data.error || "Erreur de génération") +
                (reasonSummary ? ` — ${reasonSummary}` : ""),
            },
          ]);
          return;
        }

        setMockupHtml(data.html);
        setProject(data.project || null);
        const verdict = data.security?.verdict;
        setMessages((prev) => [
          ...prev,
          {
            role: "ai",
            text: `✅ Maquette générée ! Regarde le panneau de preview à droite.${
              verdict ? ` (Security: ${verdict}, score ${data.security.globalRiskScore}/100)` : ""
            }`,
          },
        ]);

        saveGeneration({
          prompt,
          slug: data.project?.slug,
          html: data.html,
          projectFiles: data.project?.files || [],
          securityReport: data.security,
        });
      } catch (err) {
        setIsGenerating(false);
        console.error(err);
        setMessages((prev) => [
          ...prev,
          { role: "ai", text: "⚠️ Impossible de contacter le serveur backend pour la génération." },
        ]);
      }
    },
    [user, saveGeneration],
  );

  const refineMockup = useCallback(
    async (instruction) => {
      if (!instruction.trim() || !mockupHtml) return;

      setMessages((prev) => [...prev, { role: "user", text: instruction }]);
      setIsGenerating(true);

      try {
        const response = await fetch(REFINE_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ html: mockupHtml, instruction, projectId: user?.id || "web-session" }),
        });

        const data = await response.json();
        setIsGenerating(false);

        if (data.security) setSecurity(data.security);

        if (!response.ok || data.error) {
          const reasonSummary = data.reason?.recommendations?.[0];
          setMessages((prev) => [
            ...prev,
            {
              role: "ai",
              text: "⚠️ " + (data.error || "Erreur de modification") + (reasonSummary ? ` — ${reasonSummary}` : ""),
            },
          ]);
          return;
        }

        setMockupHtml(data.html);
        setProject(data.project || null);
        const verdict = data.security?.verdict;
        setMessages((prev) => [
          ...prev,
          {
            role: "ai",
            text: `✅ Site mis à jour.${
              verdict ? ` (Security: ${verdict}, score ${data.security.globalRiskScore}/100)` : ""
            }`,
          },
        ]);

        saveGeneration({
          prompt: `[Modification] ${instruction}`,
          slug: data.project?.slug,
          html: data.html,
          projectFiles: data.project?.files || [],
          securityReport: data.security,
        });
      } catch (err) {
        setIsGenerating(false);
        console.error(err);
        setMessages((prev) => [
          ...prev,
          { role: "ai", text: "⚠️ Impossible de contacter le serveur backend pour la modification." },
        ]);
      }
    },
    [mockupHtml, user, saveGeneration],
  );

  const sendMessage = useCallback(async (userText) => {
    if (!userText.trim()) return;

    setMessages((prev) => [...prev, { role: "user", text: userText }]);
    setIsTyping(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userMessage: userText,
          history: historyRef.current,
          projectId: "web-session",
        }),
      });

      const data = await response.json();
      setIsTyping(false);

      if (!response.ok || data.error) {
        setMessages((prev) => [...prev, { role: "ai", text: "⚠️ Erreur backend : " + data.error }]);
        return;
      }

      setMessages((prev) => [...prev, { role: "ai", text: data.reply }]);
      historyRef.current.push({ role: "user", content: userText });
      historyRef.current.push({ role: "model", content: data.reply });
    } catch (err) {
      setIsTyping(false);
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: "⚠️ Impossible de contacter le serveur backend.",
        },
      ]);
    }
  }, []);

  return {
    messages,
    isTyping,
    sendMessage,
    formatText,
    escapeHtml,
    mockupHtml,
    project,
    isGenerating,
    generateMockup,
    refineMockup,
    security,
    history,
    historyLoading,
    loadFromHistory,
  };
}
