"use client";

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

const DEFAULT_STATE: MindxState = {
  cards: [],
  questions: [],
  sessions: [],
};

function playCompletionChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
              No flashcards yet. Create your first study card below.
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
              No practice questions yet. Add an MCQ question below to test yourself.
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