import { useEffect, useState, type FormEvent } from "react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  model?: string;
  timestamp: string;
  actionBadge?: string;
}

type EngineProvider = "ollama" | "groq" | "gemini";

const STORAGE_KEY = "nexora.nova.chat.v1";
const ENGINE_SETTINGS_KEY = "nexora.nova.engine.v1";

function executeWorkspaceActions(replyText: string): { cleanReply: string; badges: string[] } {
  const badges: string[] = [];
  const lines = replyText.split(/\r?\n/);
  const keptLines: string[] = [];

  for (const line of lines) {
    const taskMatch = line.match(/^\s*\[ADD_TASK:\s*(.+?)\]\s*$/i);
    const cardMatch = line.match(/^\s*\[ADD_CARD:\s*(.+?)\s*\|\s*(.+?)\]\s*$/i);

    if (taskMatch) {
      const title = taskMatch[1].trim();
      if (title) {
        try {
          const raw = localStorage.getItem("nexora.life.v1");
          const life = raw ? JSON.parse(raw) : {};
          const tasks = Array.isArray(life.tasks) ? life.tasks : [];
          tasks.unshift({
            id: String(Date.now() + Math.random()),
            title,
            done: false,
            reminder: "Added by NOVA AI",
          });
          localStorage.setItem("nexora.life.v1", JSON.stringify({ ...life, tasks }));
          badges.push(`Saved Task: "${title}"`);
        } catch {}
      }
    } else if (cardMatch) {
      const front = cardMatch[1].trim();
      const back = cardMatch[2].trim();
      if (front && back) {
        try {
          const raw = localStorage.getItem("nexora.mindx.v1");
          const mindx = raw ? JSON.parse(raw) : {};
          const cards = Array.isArray(mindx.cards) ? mindx.cards : [];
          cards.unshift({
            id: String(Date.now() + Math.random()),
            deck: "NOVA AI",
            front,
            back,
            mastered: false,
          });
          localStorage.setItem("nexora.mindx.v1", JSON.stringify({ ...mindx, cards }));
          badges.push(`Saved Flashcard: "${front}"`);
        } catch {}
      }
    } else {
      keptLines.push(line);
    }
  }

  return { cleanReply: keptLines.join("\n").trim(), badges };
}

function tryDirectLocalCommand(prompt: string): { reply: string; badge: string } | null {
  const taskCmd = prompt.match(/^(?:add|create|save)\s+task[:\-]?\s+(.+)$/i);
  if (taskCmd) {
    const title = taskCmd[1].trim();
    const { badges } = executeWorkspaceActions(`[ADD_TASK: ${title}]`);
    if (badges.length > 0) {
      return {
        reply: `Done! I've added "${title}" directly to your LIFE task list.`,
        badge: badges[0],
      };
    }
  }

  const cardCmd = prompt.match(/^(?:add|create|save)\s+(?:flash)?card[:\-]?\s+(.+?)\s*\|\s*(.+)$/i);
  if (cardCmd) {
    const front = cardCmd[1].trim();
    const back = cardCmd[2].trim();
    const { badges } = executeWorkspaceActions(`[ADD_CARD: ${front} | ${back}]`);
    if (badges.length > 0) {
      return {
        reply: `Done! I've saved the flashcard "${front}" into your MINDX deck.`,
        badge: badges[0],
      };
    }
  }

  return null;
}

function buildLiveWorkspaceContext(): string {
  try {
    const lifeRaw = localStorage.getItem("nexora.life.v1");
    const mindxRaw = localStorage.getItem("nexora.mindx.v1");
    const life = lifeRaw ? JSON.parse(lifeRaw) : {};
    const mindx = mindxRaw ? JSON.parse(mindxRaw) : {};

    const tasks = Array.isArray(life.tasks) ? life.tasks : [];
    const habits = Array.isArray(life.habits) ? life.habits : [];
    const notes = Array.isArray(life.notes) ? life.notes : [];
    const goals = Array.isArray(life.goals) ? life.goals : [];
    const cards = Array.isArray(mindx.cards) ? mindx.cards : [];
    const sessions = Array.isArray(mindx.sessions) ? mindx.sessions : [];

    const pendingTasks = tasks
      .filter((t: { done?: boolean }) => !t.done)
      .map((t: { title: string; reminder?: string }) => (t.reminder ? `${t.title} (${t.reminder})` : t.title));
    const pendingHabits = habits
      .filter((h: { doneToday?: boolean }) => !h.doneToday)
      .map((h: { title: string; streak?: number }) => `${h.title} [streak: ${h.streak || 0}]`);
    const activeGoals = goals.map((g: { title: string; progress?: number }) => `${g.title}: ${g.progress || 0}%`);
    const recentNotes = notes.slice(0, 3).map((n: { title: string; body: string }) => `${n.title}: ${n.body}`);
    const unmasteredCards = cards
      .filter((c: { mastered?: boolean }) => !c.mastered)
      .slice(0, 6)
      .map((c: { deck: string; front: string; back: string }) => `[${c.deck}] Q: ${c.front} | A: ${c.back}`);
    const totalStudyMins = sessions.reduce((acc: number, s: { minutes?: number }) => acc + (s.minutes || 0), 0);

    return [
      "You are NOVA AI, the intelligent personal copilot inside NEXORA OS.",
      "Use the user's live workspace data below to give concrete, personalized, actionable answers.",
      "ACTION COMMANDS: When the user asks you to add/create a task or flashcard, include exact command tags on separate lines at the end of your reply:",
      "- To add a task: [ADD_TASK: Task title here]",
      "- To add a flashcard: [ADD_CARD: Question or front | Answer or back]",
      "",
      "--- LIVE WORKSPACE SNAPSHOT ---",
      `Pending Tasks (${pendingTasks.length}): ${pendingTasks.join("; ") || "None"}`,
      `Remaining Habits Today (${pendingHabits.length}): ${pendingHabits.join("; ") || "All completed"}`,
      `Goals / Milestones: ${activeGoals.join("; ") || "None"}`,
      `Recent Notes: ${recentNotes.join(" | ") || "None"}`,
      `Study Time Logged: ${totalStudyMins} mins across ${sessions.length} sessions`,
      `Flashcards Needing Review (${unmasteredCards.length} shown): ${unmasteredCards.join(" || ") || "None"}`,
    ].join("\n");
  } catch {
    return "You are NOVA AI, the personal assistant inside NEXORA OS. Be concise, practical, and clear.";
  }
}

function generateOfflineWorkspaceReply(prompt: string): string {
  const q = prompt.toLowerCase();
  let tasks: { title: string; reminder?: string; done: boolean }[] = [];
  let habits: { title: string; streak: number; doneToday: boolean }[] = [];
  let notes: { title: string; body: string }[] = [];
  let goals: { title: string; progress: number }[] = [];
  let cards: { deck: string; front: string; mastered: boolean }[] = [];
  let sessions: { subject: string; minutes: number }[] = [];

  try {
    const lifeRaw = localStorage.getItem("nexora.life.v1");
    if (lifeRaw) {
      const life = JSON.parse(lifeRaw);
      tasks = Array.isArray(life.tasks) ? life.tasks : [];
      habits = Array.isArray(life.habits) ? life.habits : [];
      notes = Array.isArray(life.notes) ? life.notes : [];
      goals = Array.isArray(life.goals) ? life.goals : [];
    }
    const mindxRaw = localStorage.getItem("nexora.mindx.v1");
    if (mindxRaw) {
      const mindx = JSON.parse(mindxRaw);
      cards = Array.isArray(mindx.cards) ? mindx.cards : [];
      sessions = Array.isArray(mindx.sessions) ? mindx.sessions : [];
    }
  } catch {}

  const pendingTasks = tasks.filter((t) => !t.done);
  const pendingHabits = habits.filter((h) => !h.doneToday);
  const unmasteredCards = cards.filter((c) => !c.mastered);
  const totalStudyMins = sessions.reduce((acc, s) => acc + (s.minutes || 0), 0);

  if (q.includes("study") || q.includes("quiz") || q.includes("mindx")) {
    return [
      "Offline Study Checklist (from MINDX):",
      `• Unmastered Flashcards: ${unmasteredCards.length} of ${cards.length}`,
      `• Total Study Logged: ${totalStudyMins} minutes across ${sessions.length} sessions`,
      unmasteredCards.length > 0
        ? `• Next card to review [${unmasteredCards[0].deck}]: "${unmasteredCards[0].front}"`
        : "• Tip: Type 'Add card: Question | Answer' to save a flashcard right from chat.",
    ].join("\n");
  }

  return [
    "Workspace Synthesis (from LIFE & MINDX):",
    `• Pending Tasks: ${pendingTasks.length} (${pendingTasks.slice(0, 3).map((t) => t.title).join(", ") || "None"})`,
    `• Habits Left Today: ${pendingHabits.length} (${pendingHabits.slice(0, 3).map((h) => h.title).join(", ") || "All done"})`,
    `• Active Milestones: ${goals.length > 0 ? goals.map((g) => `${g.title} (${g.progress}%)`).join(", ") : "None set yet"}`,
    `• Saved Notes: ${notes.length} · Study Logged: ${totalStudyMins} min`,
  ].join("\n");
}

export function NovaAssistant() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncContext, setSyncContext] = useState(true);
  const [provider, setProvider] = useState<EngineProvider>("ollama");
  const [apiKey, setApiKey] = useState("");
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [engineStatus, setEngineStatus] = useState<{ online: boolean; models: string[] }>({
    online: false,
    models: [],
  });
  const [selectedModel, setSelectedModel] = useState("llama3.2");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  async function checkEngine() {
    try {
      const res = await fetch("/api/nova");
      const data = await res.json();
      const models = Array.isArray(data.models) ? data.models : [];
      setEngineStatus({ online: Boolean(data.online), models });
      if (provider === "ollama" && models.length > 0 && !models.includes(selectedModel)) {
        setSelectedModel(models[0]);
      }
    } catch {
      setEngineStatus({ online: false, models: [] });
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setMessages(parsed);
      }
      const savedEngine = localStorage.getItem(ENGINE_SETTINGS_KEY);
      if (savedEngine) {
        const cfg = JSON.parse(savedEngine);
        if (cfg.provider === "groq" || cfg.provider === "gemini" || cfg.provider === "ollama") {
          setProvider(cfg.provider);
        }
        if (typeof cfg.apiKey === "string") setApiKey(cfg.apiKey);
        if (typeof cfg.selectedModel === "string" && cfg.selectedModel) setSelectedModel(cfg.selectedModel);
      }
    } catch {}
    checkEngine();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {}
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem(
        ENGINE_SETTINGS_KEY,
        JSON.stringify({ provider, apiKey, selectedModel })
      );
    } catch {}
  }, [provider, apiKey, selectedModel]);

  function handleProviderChange(next: EngineProvider) {
    setProvider(next);
    setStatusNotice(null);
    if (next === "groq") {
      setSelectedModel("llama-3.3-70b-versatile");
      if (!apiKey) setShowKeyPanel(true);
    } else if (next === "gemini") {
      setSelectedModel("gemini-2.5-flash");
      if (!apiKey) setShowKeyPanel(true);
    } else {
      setSelectedModel(engineStatus.models[0] || "llama3.2");
      setShowKeyPanel(false);
    }
  }

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setStatusNotice(null);
    const userMsg: ChatMessage = {
      id: String(Date.now()),
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setPrompt("");

    // Instant local execution for explicit "Add task: ..." or "Add card: Q | A" commands
    const directResult = tryDirectLocalCommand(trimmed);
    if (directResult) {
      const assistantMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: "assistant",
        content: directResult.reply,
        model: "NEXORA Action Engine",
        actionBadge: directResult.badge,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages([...nextHistory, assistantMsg]);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/nova", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          apiKey,
          model: selectedModel,
          systemPrompt: syncContext ? buildLiveWorkspaceContext() : undefined,
          messages: nextHistory.slice(-12).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.offline && provider === "ollama") {
          setEngineStatus({ online: false, models: [] });
          const fallbackMsg: ChatMessage = {
            id: String(Date.now() + 1),
            role: "assistant",
            content: generateOfflineWorkspaceReply(trimmed),
            model: "NEXORA Local Synthesis",
            timestamp: new Date().toLocaleTimeString(),
          };
          setMessages([...nextHistory, fallbackMsg]);
          return;
        }
        setStatusNotice(data.error || "AI engine returned an error.");
        return;
      }

      const rawReply = data.reply || "(Empty response from model)";
      const { cleanReply, badges } = executeWorkspaceActions(rawReply);

      const assistantMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: "assistant",
        content: cleanReply || rawReply,
        model: data.model || selectedModel,
        actionBadge: badges.length > 0 ? badges.join(" · ") : undefined,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages([...nextHistory, assistantMsg]);
    } catch {
      const fallbackMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: "assistant",
        content: generateOfflineWorkspaceReply(trimmed),
        model: "NEXORA Local Synthesis",
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages([...nextHistory, fallbackMsg]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendPrompt(prompt);
  }

  const isCloudReady = (provider === "groq" || provider === "gemini") && apiKey.trim().length > 0;
  const isEngineReady = provider === "ollama" ? engineStatus.online : isCloudReady;

  return (
    <div className="space-y-4">
      <div className="glass-surface rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={[
                "h-2.5 w-2.5 rounded-full",
                isEngineReady
                  ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]"
                  : "bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.6)]",
              ].join(" ")}
            />
            <span className="text-xs text-slate-200 font-medium">
              {provider === "ollama"
                ? engineStatus.online
                  ? `Local Ollama Online (${engineStatus.models.length} models)`
                  : "Built-in Workspace Mode (Ollama Offline)"
                : isCloudReady
                ? `${provider === "groq" ? "Cloud Groq" : "Cloud Gemini"} Ready`
                : `${provider === "groq" ? "Cloud Groq" : "Cloud Gemini"} (Add API Key)`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value as EngineProvider)}
              aria-label="Select AI Provider"
              className="rounded-lg text-xs bg-white/[0.05] border border-white/[0.12] px-2.5 py-1 text-slate-200 focus:outline-none"
            >
              <option value="ollama" className="bg-[#080B18]">
                Local Ollama
              </option>
              <option value="groq" className="bg-[#080B18]">
                Cloud Groq (Free)
              </option>
              <option value="gemini" className="bg-[#080B18]">
                Cloud Gemini (Free)
              </option>
            </select>

            {provider !== "ollama" && (
              <button
                type="button"
                onClick={() => setShowKeyPanel((v) => !v)}
                className={[
                  "rounded-lg px-2.5 py-1 text-xs border transition-colors",
                  apiKey.trim()
                    ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                    : "border-amber-400/40 bg-amber-500/15 text-amber-200",
                ].join(" ")}
              >
                {apiKey.trim() ? "API Key Saved" : "Set API Key"}
              </button>
            )}

            <button
              type="button"
              onClick={() => setSyncContext((v) => !v)}
              className={[
                "rounded-lg px-2.5 py-1 text-xs border transition-colors",
                syncContext
                  ? "border-violet-400/40 bg-violet-500/15 text-violet-200"
                  : "glass-pill text-slate-400",
              ].join(" ")}
            >
              {syncContext ? "Workspace Context: ON" : "Workspace Context: OFF"}
            </button>

            {provider === "ollama" && engineStatus.models.length > 0 ? (
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                aria-label="Select local model"
                className="rounded-lg text-xs bg-white/[0.05] border border-white/[0.12] px-2.5 py-1 text-slate-200 focus:outline-none"
              >
                {engineStatus.models.map((m) => (
                  <option key={m} value={m} className="bg-[#080B18]">
                    {m}
                  </option>
                ))}
              </select>
            ) : provider === "groq" ? (
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                aria-label="Select Groq model"
                className="rounded-lg text-xs bg-white/[0.05] border border-white/[0.12] px-2.5 py-1 text-slate-200 focus:outline-none"
              >
                <option value="llama-3.3-70b-versatile" className="bg-[#080B18]">
                  llama-3.3-70b-versatile
                </option>
                <option value="llama-3.1-8b-instant" className="bg-[#080B18]">
                  llama-3.1-8b-instant
                </option>
              </select>
            ) : provider === "gemini" ? (
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                aria-label="Select Gemini model"
                className="rounded-lg text-xs bg-white/[0.05] border border-white/[0.12] px-2.5 py-1 text-slate-200 focus:outline-none"
              >
                <option value="gemini-2.5-flash" className="bg-[#080B18]">
                  gemini-2.5-flash
                </option>
                <option value="gemini-2.0-flash" className="bg-[#080B18]">
                  gemini-2.0-flash
                </option>
              </select>
            ) : (
              <input
                type="text"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                aria-label="Model name"
                placeholder="llama3.2"
                className="w-28 rounded-lg text-xs bg-white/[0.05] border border-white/[0.12] px-2.5 py-1 text-slate-200 focus:outline-none"
              />
            )}

            {provider === "ollama" && (
              <button
                type="button"
                onClick={checkEngine}
                className="rounded-lg glass-pill px-2.5 py-1 text-xs text-slate-300 hover:text-white transition-colors"
              >
                Recheck
              </button>
            )}

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setStatusNotice(null);
                }}
                className="rounded-lg glass-pill px-2.5 py-1 text-xs text-slate-400 hover:text-rose-200 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {provider !== "ollama" && showKeyPanel && (
          <div className="pt-2 border-t border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                provider === "groq"
                  ? "Paste free Groq API key (gsk_...) — stored locally in your browser"
                  : "Paste free Google AI Studio Gemini API key (AIza...) — stored locally"
              }
              className="flex-1 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-300/45"
            />
            <button
              type="button"
              onClick={() => setShowKeyPanel(false)}
              className="rounded-xl px-3.5 py-1.5 text-xs font-medium text-white bg-violet-500/70 hover:bg-violet-500 transition-colors"
            >
              Done
            </button>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="glass-surface rounded-2xl p-5 space-y-3"
      >
        <label
          htmlFor="nova-input"
          className="block text-xs font-medium text-slate-400"
        >
          ASK NOVA AI OR RUN ACTION COMMANDS
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="nova-input"
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Ask anything, or try "Add task: Revise Physics" / "Add card: Q | A"...'
            className="flex-1 rounded-xl bg-white/[0.04] border border-white/[0.1] px-4 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-300/45"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl px-5 py-2 text-sm font-medium text-white bg-gradient-to-r from-violet-500/75 to-indigo-500/75 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 transition-all border border-white/15"
          >
            {loading ? "Thinking..." : "Send"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {[
            "Add task: Complete 20 Physics numericals",
            "Add card: Gauss's Law | Total electric flux = q_enclosed / ε₀",
            "Prioritize my pending LIFE tasks for today",
          ].map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => sendPrompt(suggestion)}
              className="rounded-full glass-pill px-3 py-1 text-xs text-slate-300 hover:text-white transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </form>

      {statusNotice && (
        <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 p-4 text-xs text-rose-200">
          {statusNotice}
        </div>
      )}

      <div className="space-y-3">
        {messages.length === 0 ? (
          <div className="glass-surface rounded-2xl p-5 text-xs text-slate-400">
            NOVA AI reads your live LIFE &amp; MINDX workspace and can create tasks or flashcards directly from chat—using Local Ollama on your PC or Cloud Groq / Gemini on any device.
          </div>
        ) : (
          [...messages].reverse().map((msg) => (
            <div key={msg.id} className="glass-surface rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className={msg.role === "user" ? "text-sky-300 font-medium" : "text-violet-300 font-medium"}>
                  {msg.role === "user" ? "You" : msg.model ? `NOVA AI (${msg.model})` : "NOVA AI"}
                </span>
                <span>{msg.timestamp}</span>
              </div>
              <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                {msg.content}
              </p>
              {msg.actionBadge && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  <span>✓</span>
                  <span>{msg.actionBadge}</span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}