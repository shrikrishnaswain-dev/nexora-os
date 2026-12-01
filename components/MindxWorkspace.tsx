import { useEffect, useRef, useState, type FormEvent } from "react";

interface Flashcard {
  id: string;
  deck: string;
  front: string;
  back: string;
  mastered: boolean;
}

interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
}

interface StudySession {
  id: string;
  subject: string;
  minutes: number;
  date: string;
}

interface MindxState {
  cards: Flashcard[];
  questions: QuizQuestion[];
  sessions: StudySession[];
}

const STORAGE_KEY = "nexora.mindx.v1";
const NOVA_ENGINE_KEY = "nexora.nova.engine.v1";

const DEFAULT_STATE: MindxState = {
  cards: [],
  questions: [],
  sessions: [],
};

function playCompletionChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {}
}

function extractJsonArray(rawText: string): unknown[] {
  const cleaned = rawText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AI did not return a valid JSON array.");
  }
  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  if (!Array.isArray(parsed)) {
    throw new Error("Expected a JSON array.");
  }
  return parsed;
}

export function MindxWorkspace() {
  const [tab, setTab] = useState<"flashcards" | "quiz" | "sessions">("flashcards");
  const [state, setState] = useState<MindxState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);

  // Pomodoro Focus Timer state
  const [presetMins, setPresetMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [focusTopic, setFocusTopic] = useState("");
  const [timerNotice, setTimerNotice] = useState<string | null>(null);
  const completedRef = useRef(false);

  // AI Study Generator state
  const [aiTopic, setAiTopic] = useState("");
  const [aiGenerating, setAiGenerating] = useState<"cards" | "quiz" | null>(null);
  const [aiNotice, setAiNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Flashcard study & form state
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [deckName, setDeckName] = useState("");
  const [cardFront, setCardFront] = useState("");
  const [cardBack, setCardBack] = useState("");

  // Quiz state
  const [qTopic, setQTopic] = useState("");
  const [qText, setQText] = useState("");
  const [opt0, setOpt0] = useState("");
  const [opt1, setOpt1] = useState("");
  const [opt2, setOpt2] = useState("");
  const [opt3, setOpt3] = useState("");
  const [correctIdx, setCorrectIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  // Study log state
  const [subject, setSubject] = useState("");
  const [minutes, setMinutes] = useState("30");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setState({
          cards: Array.isArray(parsed.cards) ? parsed.cards : [],
          questions: Array.isArray(parsed.questions) ? parsed.questions : [],
          sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        });
      }
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state, loaded]);

  // Countdown tick & auto-log on completion
  useEffect(() => {
    if (!timerRunning) return;
    completedRef.current = false;

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setTimerRunning(false);
          if (!completedRef.current) {
            completedRef.current = true;
            playCompletionChime();
            const label = focusTopic.trim() || "Pomodoro Deep Focus";
            setState((s) => ({
              ...s,
              sessions: [
                {
                  id: String(Date.now()),
                  subject: label,
                  minutes: presetMins,
                  date: new Date().toLocaleDateString(),
                },
                ...s.sessions,
              ],
            }));
            setTimerNotice(`Logged ${presetMins} min for "${label}"!`);
          }
          return presetMins * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timerRunning, presetMins, focusTopic]);

  async function generateStudyContent(mode: "cards" | "quiz") {
    const topic = aiTopic.trim();
    if (!topic || aiGenerating) return;

    setAiNotice(null);
    setAiGenerating(mode);

    let provider = "ollama";
    let apiKey = "";
    let model = "llama3.2";

    try {
      const rawCfg = localStorage.getItem(NOVA_ENGINE_KEY);
      if (rawCfg) {
        const cfg = JSON.parse(rawCfg);
        if (cfg.provider) provider = cfg.provider;
        if (cfg.apiKey) apiKey = cfg.apiKey;
        if (cfg.selectedModel) model = cfg.selectedModel;
      }
    } catch {}

    const systemPrompt =
      mode === "cards"
        ? 'You are a study flashcard generator. Return ONLY a valid JSON array of 5 objects with keys "front" (concise question/concept) and "back" (clear, accurate answer/formula). No markdown, no extra commentary.'
        : 'You are a practice MCQ generator. Return ONLY a valid JSON array of 4 objects with keys "question" (string), "options" (array of exactly 4 strings), and "correctIndex" (integer 0-3). No markdown, no extra commentary.';

    const userMessage =
      mode === "cards"
        ? `Generate 5 high-yield study flashcards on: ${topic}`
        : `Generate 4 conceptual multiple-choice questions on: ${topic}`;

    try {
      const res = await fetch("/api/nova", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          apiKey,
          model,
          systemPrompt,
          messages: [{ role: "user", content: userMessage }],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAiNotice({
          type: "err",
          text:
            data.offline
              ? "Local Ollama is offline. Set your free Cloud Groq or Gemini API key in NOVA AI first!"
              : data.error || "Failed to generate study items.",
        });
        return;
      }

      const items = extractJsonArray(data.reply || "");
      const deckLabel = topic.length > 32 ? `${topic.slice(0, 32)}...` : topic;

      if (mode === "cards") {
        const newCards: Flashcard[] = items
          .map((item, idx) => {
            const obj = item as { front?: unknown; back?: unknown };
            const front = typeof obj.front === "string" ? obj.front.trim() : "";
            const back = typeof obj.back === "string" ? obj.back.trim() : "";
            if (!front || !back) return null;
            return {
              id: `${Date.now()}-${idx}`,
              deck: deckLabel,
              front,
              back,
              mastered: false,
            };
          })
          .filter((c): c is Flashcard => c !== null);

        if (newCards.length === 0) throw new Error("No valid flashcards parsed.");

        setState((prev) => ({
          ...prev,
          cards: [...newCards, ...prev.cards],
        }));
        setCardIndex(0);
        setFlipped(false);
        setTab("flashcards");
        setAiTopic("");
        setAiNotice({
          type: "ok",
          text: `Generated ${newCards.length} flashcards for "${deckLabel}"!`,
        });
      } else {
        const newQuestions: QuizQuestion[] = items
          .map((item, idx) => {
            const obj = item as {
              question?: unknown;
              options?: unknown;
              correctIndex?: unknown;
            };
            const question = typeof obj.question === "string" ? obj.question.trim() : "";
            const opts = Array.isArray(obj.options)
              ? obj.options.map((o) => String(o).trim())
              : [];
            const correctIndex =
              typeof obj.correctIndex === "number" &&
              obj.correctIndex >= 0 &&
              obj.correctIndex <= 3
                ? obj.correctIndex
                : 0;
            if (!question || opts.length < 4) return null;
            return {
              id: `${Date.now()}-q-${idx}`,
              topic: deckLabel,
              question,
              options: [opts[0], opts[1], opts[2], opts[3]] as [string, string, string, string],
              correctIndex,
            };
          })
          .filter((q): q is QuizQuestion => q !== null);

        if (newQuestions.length === 0) throw new Error("No valid quiz questions parsed.");

        setState((prev) => ({
          ...prev,
          questions: [...newQuestions, ...prev.questions],
        }));
        setTab("quiz");
        setAiTopic("");
        setAiNotice({
          type: "ok",
          text: `Generated ${newQuestions.length} practice MCQs for "${deckLabel}"!`,
        });
      }
    } catch (err) {
      setAiNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Could not parse AI response. Try again.",
      });
    } finally {
      setAiGenerating(null);
    }
  }

  function selectPreset(mins: number) {
    setTimerRunning(false);
    setPresetMins(mins);
    setSecondsLeft(mins * 60);
    setTimerNotice(null);
  }

  function finishAndLogElapsed() {
    const elapsedSeconds = presetMins * 60 - secondsLeft;
    const elapsedMins = Math.max(1, Math.round(elapsedSeconds / 60));
    const label = focusTopic.trim() || "Pomodoro Focus";
    setTimerRunning(false);
    setSecondsLeft(presetMins * 60);
    playCompletionChime();
    setState((s) => ({
      ...s,
      sessions: [
        {
          id: String(Date.now()),
          subject: label,
          minutes: elapsedMins,
          date: new Date().toLocaleDateString(),
        },
        ...s.sessions,
      ],
    }));
    setTimerNotice(`Logged ${elapsedMins} min for "${label}"!`);
  }

  function addCard(e: FormEvent) {
    e.preventDefault();
    const front = cardFront.trim();
    const back = cardBack.trim();
    if (!front || !back) return;
    setState((prev) => ({
      ...prev,
      cards: [
        ...prev.cards,
        {
          id: String(Date.now()),
          deck: deckName.trim() || "General",
          front,
          back,
          mastered: false,
        },
      ],
    }));
    setCardFront("");
    setCardBack("");
  }

  function addQuestion(e: FormEvent) {
    e.preventDefault();
    const question = qText.trim();
    const options: [string, string, string, string] = [
      opt0.trim(),
      opt1.trim(),
      opt2.trim(),
      opt3.trim(),
    ];
    if (!question || options.some((o) => !o)) return;
    setState((prev) => ({
      ...prev,
      questions: [
        ...prev.questions,
        {
          id: String(Date.now()),
          topic: qTopic.trim() || "Practice",
          question,
          options,
          correctIndex: correctIdx,
        },
      ],
    }));
    setQText("");
    setOpt0("");
    setOpt1("");
    setOpt2("");
    setOpt3("");
    setCorrectIdx(0);
  }

  function logSession(e: FormEvent) {
    e.preventDefault();
    const mins = Math.max(1, parseInt(minutes, 10) || 0);
    if (!mins) return;
    setState((prev) => ({
      ...prev,
      sessions: [
        {
          id: String(Date.now()),
          subject: subject.trim() || "Focused Study",
          minutes: mins,
          date: new Date().toLocaleDateString(),
        },
        ...prev.sessions,
      ],
    }));
    setSubject("");
  }

  const masteredCount = state.cards.filter((c) => c.mastered).length;
  const totalMinutes = state.sessions.reduce((acc, s) => acc + s.minutes, 0);
  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = state.questions.filter(
    (q) => selectedAnswers[q.id] === q.correctIndex
  ).length;

  const safeIndex = state.cards.length > 0 ? cardIndex % state.cards.length : 0;
  const activeCard = state.cards[safeIndex];

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secsDisplay = String(secondsLeft % 60).padStart(2, "0");
  const hasElapsed = secondsLeft < presetMins * 60;

  return (
    <div className="space-y-4">
      {/* Top Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-surface rounded-2xl p-3.5">
          <p className="text-[11px] text-slate-400">Flashcards Mastered</p>
          <p className="text-lg font-semibold text-indigo-300 mt-0.5">
            {masteredCount}/{state.cards.length}
          </p>
        </div>
        <div className="glass-surface rounded-2xl p-3.5">
          <p className="text-[11px] text-slate-400">Quiz Score</p>
          <p className="text-lg font-semibold text-white mt-0.5">
            {correctCount}/{answeredCount}
          </p>
        </div>
        <div className="glass-surface rounded-2xl p-3.5">
          <p className="text-[11px] text-slate-400">Study Logged</p>
          <p className="text-lg font-semibold text-sky-300 mt-0.5">{totalMinutes} min</p>
        </div>
        <div className="glass-surface rounded-2xl p-3.5">
          <p className="text-[11px] text-slate-400">Question Bank</p>
          <p className="text-lg font-semibold text-white mt-0.5">{state.questions.length}</p>
        </div>
      </div>

      {/* Built-in Pomodoro Focus Timer */}
      <div className="glass-surface rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-indigo-400/20">
        <div className="flex items-center gap-4">
          <div className="rounded-2xl bg-[#080B18]/80 border border-white/10 px-4 py-2.5 text-center min-w-[116px]">
            <p className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-white tabular-nums">
              {minsDisplay}:{secsDisplay}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300 mt-0.5">
              {timerRunning ? "Focusing" : "Pomodoro"}
            </p>
          </div>

          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {[15, 25, 50].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => selectPreset(m)}
                  className={[
                    "rounded-full px-2.5 py-0.5 font-mono text-[11px] transition-colors",
                    presetMins === m
                      ? "bg-indigo-500/30 border border-indigo-400/45 text-indigo-200"
                      : "glass-pill text-slate-400 hover:text-white",
                  ].join(" ")}
                >
                  {m}m
                </button>
              ))}
              {timerNotice && (
                <span className="text-xs text-emerald-300 font-medium ml-1">
                  ✓ {timerNotice}
                </span>
              )}
            </div>

            <input
              type="text"
              value={focusTopic}
              onChange={(e) => setFocusTopic(e.target.value)}
              placeholder="Current focus topic (auto-logs to Study Log)..."
              className="w-full sm:w-72 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-300/45"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTimerNotice(null);
              setTimerRunning((r) => !r);
            }}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-500 to-violet-500 hover:brightness-110 transition-all border border-white/15"
          >
            {timerRunning ? "Pause" : hasElapsed ? "Resume" : "Start Focus"}
          </button>

          {hasElapsed && (
            <button
              type="button"
              onClick={finishAndLogElapsed}
              className="rounded-xl px-3.5 py-2 text-xs font-medium text-emerald-200 bg-emerald-500/15 border border-emerald-400/30 hover:bg-emerald-500/25 transition-colors"
            >
              Finish &amp; Log
            </button>
          )}

          <button
            type="button"
            onClick={() => selectPreset(presetMins)}
            className="rounded-xl glass-pill px-3 py-2 text-xs text-slate-300 hover:text-white transition-colors"
          >
            Reset
          </button>
        </div>
      </div>

      {/* AI Deck & Quiz Generator */}
      <div className="glass-surface rounded-2xl p-4 space-y-3 border border-violet-400/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-violet-200">
            AI Study Generator (Uses your NOVA AI Engine)
          </p>
          {aiNotice && (
            <span
              className={`text-xs font-medium ${
                aiNotice.type === "ok" ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {aiNotice.text}
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            placeholder="Enter a topic or paste notes (e.g. Rotational Motion, Electrochemistry)..."
            className="flex-1 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-300/45"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!aiTopic.trim() || aiGenerating !== null}
              onClick={() => generateStudyContent("cards")}
              className="rounded-xl px-3.5 py-2 text-xs font-medium text-white bg-violet-500/75 hover:bg-violet-500 disabled:opacity-50 transition-colors border border-white/15"
            >
              {aiGenerating === "cards" ? "Generating..." : "+ 5 AI Flashcards"}
            </button>
            <button
              type="button"
              disabled={!aiTopic.trim() || aiGenerating !== null}
              onClick={() => generateStudyContent("quiz")}
              className="rounded-xl px-3.5 py-2 text-xs font-medium text-sky-200 bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-50 transition-colors border border-sky-400/30"
            >
              {aiGenerating === "quiz" ? "Generating..." : "+ 4 AI MCQs"}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "flashcards", label: `Flashcards (${state.cards.length})` },
            { key: "quiz", label: `Practice Quiz (${state.questions.length})` },
            { key: "sessions", label: `Study Log (${state.sessions.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={[
              "rounded-full px-4 py-1.5 text-xs font-medium transition-all",
              tab === item.key
                ? "glass-nav-active text-white"
                : "glass-pill text-slate-300 hover:text-white",
            ].join(" ")}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "flashcards" && (
        <div className="space-y-4">
          {activeCard ? (
            <div className="glass-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-indigo-300 font-medium">
                  Deck: {activeCard.deck}
                </span>
                <span className="text-slate-400">
                  Card {safeIndex + 1} of {state.cards.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setFlipped((v) => !v)}
                className="w-full rounded-xl bg-white/[0.035] hover:bg-white/[0.06] border border-white/[0.08] p-6 text-left transition-colors min-h-[130px] flex flex-col justify-center"
              >
                <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                  {flipped ? "Answer (click to show prompt)" : "Prompt (click to flip)"}
                </p>
                <p className="text-sm font-medium text-white whitespace-pre-wrap leading-relaxed">
                  {flipped ? activeCard.back : activeCard.front}
                </p>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setCardIndex((i) => (i - 1 + state.cards.length) % state.cards.length);
                    }}
                    className="rounded-xl glass-pill px-3 py-1.5 text-xs text-slate-200 hover:text-white"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setCardIndex((i) => (i + 1) % state.cards.length);
                    }}
                    className="rounded-xl glass-pill px-3 py-1.5 text-xs text-slate-200 hover:text-white"
                  >
                    Next
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        cards: prev.cards.map((c) =>
                          c.id === activeCard.id ? { ...c, mastered: !c.mastered } : c
                        ),
                      }))
                    }
                    className={[
                      "rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors",
                      activeCard.mastered
                        ? "bg-emerald-500/20 border-emerald-400/35 text-emerald-200"
                        : "glass-pill text-slate-200 hover:text-white border-white/10",
                    ].join(" ")}
                  >
                    {activeCard.mastered ? "Mastered" : "Mark Mastered"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setState((prev) => ({
                        ...prev,
                        cards: prev.cards.filter((c) => c.id !== activeCard.id),
                      }));
                    }}
                    className="rounded-xl glass-pill px-3 py-1.5 text-xs text-slate-400 hover:text-rose-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-surface rounded-2xl p-5 text-xs text-slate-400">
              No flashcards yet. Generate 5 flashcards with AI above or create your first card below.
            </div>
          )}

          <form onSubmit={addCard} className="glass-surface rounded-2xl p-4 space-y-2.5">
            <p className="text-xs font-medium text-slate-300">Add New Flashcard</p>
            <input
              type="text"
              value={deckName}
              onChange={(e) => setDeckName(e.target.value)}
              placeholder="Deck / Subject (e.g. Physics, Algorithms)"
              className="w-full rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-300/45"
            />
            <input
              type="text"
              value={cardFront}
              onChange={(e) => setCardFront(e.target.value)}
              placeholder="Front (Question / Concept)"
              className="w-full rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-300/45"
            />
            <textarea
              rows={2}
              value={cardBack}
              onChange={(e) => setCardBack(e.target.value)}
              placeholder="Back (Answer / Explanation)"
              className="w-full rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-300/45"
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-indigo-500/75 hover:bg-indigo-500 transition-colors border border-white/15"
            >
              Add Flashcard
            </button>
          </form>
        </div>
      )}

      {tab === "quiz" && (
        <div className="space-y-4">
          {state.questions.length === 0 ? (
            <div className="glass-surface rounded-2xl p-5 text-xs text-slate-400">
              No practice questions yet. Click "+ 4 AI MCQs" above or add a question manually below.
            </div>
          ) : (
            <div className="space-y-3">
              {answeredCount > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedAnswers({})}
                    className="rounded-lg glass-pill px-3 py-1 text-xs text-slate-300 hover:text-white"
                  >
                    Reset Answers
                  </button>
                </div>
              )}
              {state.questions.map((q, idx) => {
                const chosen = selectedAnswers[q.id];
                return (
                  <div key={q.id} className="glass-surface rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-indigo-300 font-medium">
                        Q{idx + 1} · {q.topic}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            questions: prev.questions.filter((item) => item.id !== q.id),
                          }))
                        }
                        className="text-xs text-slate-500 hover:text-rose-300"
                      >
                        Delete
                      </button>
                    </div>
                    <p className="text-sm font-medium text-white">{q.question}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIndex) => {
                        const isChosen = chosen === optIndex;
                        const isCorrect = q.correctIndex === optIndex;
                        let style = "glass-pill text-slate-200 hover:text-white";
                        if (chosen !== undefined) {
                          if (isCorrect) {
                            style = "bg-emerald-500/20 border border-emerald-400/40 text-emerald-200";
                          } else if (isChosen) {
                            style = "bg-rose-500/20 border border-rose-400/40 text-rose-200";
                          }
                        }
                        return (
                          <button
                            key={optIndex}
                            type="button"
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIndex }))
                            }
                            className={`rounded-xl px-3.5 py-2 text-left text-xs transition-colors ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <form onSubmit={addQuestion} className="glass-surface rounded-2xl p-4 space-y-2.5">
            <p className="text-xs font-medium text-slate-300">Create Practice Question</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={qTopic}
                onChange={(e) => setQTopic(e.target.value)}
                placeholder="Topic (e.g. Calculus)"
                className="rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
              <input
                type="text"
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder="Question prompt..."
                className="sm:col-span-2 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { val: opt0, set: setOpt0, label: "Option A" },
                { val: opt1, set: setOpt1, label: "Option B" },
                { val: opt2, set: setOpt2, label: "Option C" },
                { val: opt3, set: setOpt3, label: "Option D" },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct-option"
                    checked={correctIdx === idx}
                    onChange={() => setCorrectIdx(idx)}
                    aria-label={`Mark ${item.label} correct`}
                  />
                  <input
                    type="text"
                    value={item.val}
                    onChange={(e) => item.set(e.target.value)}
                    placeholder={item.label}
                    className="flex-1 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-indigo-500/75 hover:bg-indigo-500 transition-colors border border-white/15"
            >
              Add Question
            </button>
          </form>
        </div>
      )}

      {tab === "sessions" && (
        <div className="space-y-3">
          <form onSubmit={logSession} className="glass-surface rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject / Topic studied..."
              className="flex-1 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
            <input
              type="number"
              min={1}
              max={600}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              placeholder="Minutes"
              className="sm:w-28 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-indigo-500/75 hover:bg-indigo-500 transition-colors border border-white/15"
            >
              Log Study
            </button>
          </form>

          {state.sessions.length === 0 ? (
            <div className="glass-surface rounded-2xl p-5 text-xs text-slate-400">
              No study sessions logged yet. Start the Pomodoro timer above or record your focus time manually.
            </div>
          ) : (
            state.sessions.map((s) => (
              <div
                key={s.id}
                className="glass-surface rounded-2xl p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-medium text-white">{s.subject}</p>
                  <p className="text-[11px] text-slate-400">{s.date}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-indigo-300">{s.minutes} min</span>
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        sessions: prev.sessions.filter((item) => item.id !== s.id),
                      }))
                    }
                    className="text-xs text-slate-500 hover:text-rose-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}