"use client";

import { useEffect, useState, type FormEvent } from "react";

interface LifeTask {
  id: string;
  title: string;
  reminder: string;
  done: boolean;
}

interface LifeHabit {
  id: string;
  title: string;
  streak: number;
  doneToday: boolean;
  lastCompletedDate?: string;
}

interface LifeNote {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}

interface LifeGoal {
  id: string;
  title: string;
  progress: number;
}

interface LifeState {
  tasks: LifeTask[];
  habits: LifeHabit[];
  notes: LifeNote[];
  goals: LifeGoal[];
}

const STORAGE_KEY = "nexora.life.v1";

const DEFAULT_STATE: LifeState = {
  tasks: [],
  habits: [],
  notes: [],
  goals: [],
};

function getDateKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function normalizeHabitsForToday(habits: LifeHabit[]): LifeHabit[] {
  const todayKey = getDateKey(0);
  const yesterdayKey = getDateKey(-1);

  return habits.map((h) => {
    const lastDate = h.lastCompletedDate;
    if (lastDate === todayKey) {
      return { ...h, doneToday: true };
    }
    if (!lastDate && h.doneToday) {
      // Legacy habit checked before date tracking was added
      return { ...h, doneToday: true, lastCompletedDate: todayKey };
    }
    if (lastDate === yesterdayKey) {
      // Completed yesterday: keep streak alive, reset check-in for today
      return { ...h, doneToday: false };
    }
    // Missed at least one full day: reset streak & check-in
    return { ...h, doneToday: false, streak: 0 };
  });
}

export function LifeWorkspace() {
  const [tab, setTab] = useState<"tasks" | "habits" | "notes" | "goals">("tasks");
  const [state, setState] = useState<LifeState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskReminder, setTaskReminder] = useState("");
  const [habitTitle, setHabitTitle] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [goalTitle, setGoalTitle] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const rawHabits = Array.isArray(parsed.habits) ? parsed.habits : [];
        setState({
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
          habits: normalizeHabitsForToday(rawHabits),
          notes: Array.isArray(parsed.notes) ? parsed.notes : [],
          goals: Array.isArray(parsed.goals) ? parsed.goals : [],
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

  function addTask(e: FormEvent) {
    e.preventDefault();
    const title = taskTitle.trim();
    if (!title) return;
    setState((prev) => ({
      ...prev,
      tasks: [
        { id: String(Date.now()), title, reminder: taskReminder.trim(), done: false },
        ...prev.tasks,
      ],
    }));
    setTaskTitle("");
    setTaskReminder("");
  }

  function addHabit(e: FormEvent) {
    e.preventDefault();
    const title = habitTitle.trim();
    if (!title) return;
    setState((prev) => ({
      ...prev,
      habits: [
        { id: String(Date.now()), title, streak: 0, doneToday: false },
        ...prev.habits,
      ],
    }));
    setHabitTitle("");
  }

  function toggleHabit(habit: LifeHabit) {
    const todayKey = getDateKey(0);
    const yesterdayKey = getDateKey(-1);

    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habit.id) return h;
        const nextDone = !h.doneToday;
        return {
          ...h,
          doneToday: nextDone,
          streak: nextDone ? h.streak + 1 : Math.max(0, h.streak - 1),
          lastCompletedDate: nextDone ? todayKey : h.streak > 1 ? yesterdayKey : undefined,
        };
      }),
    }));
  }

  function addNote(e: FormEvent) {
    e.preventDefault();
    const title = noteTitle.trim();
    const body = noteBody.trim();
    if (!title && !body) return;
    setState((prev) => ({
      ...prev,
      notes: [
        {
          id: String(Date.now()),
          title: title || "Untitled Note",
          body,
          updatedAt: new Date().toLocaleDateString(),
        },
        ...prev.notes,
      ],
    }));
    setNoteTitle("");
    setNoteBody("");
  }

  function addGoal(e: FormEvent) {
    e.preventDefault();
    const title = goalTitle.trim();
    if (!title) return;
    setState((prev) => ({
      ...prev,
      goals: [{ id: String(Date.now()), title, progress: 0 }, ...prev.goals],
    }));
    setGoalTitle("");
  }

  const completedTasks = state.tasks.filter((t) => t.done).length;
  const doneHabits = state.habits.filter((h) => h.doneToday).length;
  const avgGoalProgress =
    state.goals.length > 0
      ? Math.round(state.goals.reduce((acc, g) => acc + g.progress, 0) / state.goals.length)
      : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-surface rounded-2xl p-3.5">
          <p className="text-[11px] text-slate-400">Tasks Done</p>
          <p className="text-lg font-semibold text-white mt-0.5">
            {completedTasks}/{state.tasks.length}
          </p>
        </div>
        <div className="glass-surface rounded-2xl p-3.5">
          <p className="text-[11px] text-slate-400">Habits Today</p>
          <p className="text-lg font-semibold text-sky-300 mt-0.5">
            {doneHabits}/{state.habits.length}
          </p>
        </div>
        <div className="glass-surface rounded-2xl p-3.5">
          <p className="text-[11px] text-slate-400">Saved Notes</p>
          <p className="text-lg font-semibold text-white mt-0.5">{state.notes.length}</p>
        </div>
        <div className="glass-surface rounded-2xl p-3.5">
          <p className="text-[11px] text-slate-400">Milestone Progress</p>
          <p className="text-lg font-semibold text-violet-300 mt-0.5">{avgGoalProgress}%</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "tasks", label: `Tasks (${state.tasks.length})` },
            { key: "habits", label: `Habits (${state.habits.length})` },
            { key: "notes", label: `Notes (${state.notes.length})` },
            { key: "goals", label: `Milestones (${state.goals.length})` },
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

      {tab === "tasks" && (
        <div className="space-y-3">
          <form onSubmit={addTask} className="glass-surface rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="New task..."
              className="flex-1 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-300/45"
            />
            <input
              type="text"
              value={taskReminder}
              onChange={(e) => setTaskReminder(e.target.value)}
              placeholder="Reminder (e.g. 5:00 PM)"
              className="sm:w-48 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-300/45"
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-sky-500/75 hover:bg-sky-500 transition-colors border border-white/15"
            >
              Add Task
            </button>
          </form>

          {state.tasks.length === 0 ? (
            <div className="glass-surface rounded-2xl p-5 text-xs text-slate-400">
              No tasks yet. Add your first task or reminder above.
            </div>
          ) : (
            state.tasks.map((task) => (
              <div
                key={task.id}
                className="glass-surface rounded-2xl p-3.5 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      tasks: prev.tasks.map((t) =>
                        t.id === task.id ? { ...t, done: !t.done } : t
                      ),
                    }))
                  }
                  className="flex items-center gap-3 text-left min-w-0 flex-1"
                >
                  <span
                    className={[
                      "h-4 w-4 rounded-md border flex items-center justify-center text-[10px]",
                      task.done
                        ? "bg-sky-400/80 border-sky-300 text-slate-950 font-bold"
                        : "border-white/25",
                    ].join(" ")}
                  >
                    {task.done ? "✓" : ""}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={[
                        "text-sm truncate",
                        task.done ? "line-through text-slate-500" : "text-white",
                      ].join(" ")}
                    >
                      {task.title}
                    </p>
                    {task.reminder && (
                      <p className="text-[11px] text-sky-300/80">Reminder · {task.reminder}</p>
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      tasks: prev.tasks.filter((t) => t.id !== task.id),
                    }))
                  }
                  className="text-xs text-slate-500 hover:text-rose-300 px-2 py-1"
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "habits" && (
        <div className="space-y-3">
          <form onSubmit={addHabit} className="glass-surface rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={habitTitle}
              onChange={(e) => setHabitTitle(e.target.value)}
              placeholder="New daily habit (e.g. 30m focused revision)..."
              className="flex-1 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-300/45"
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-sky-500/75 hover:bg-sky-500 transition-colors border border-white/15"
            >
              Add Habit
            </button>
          </form>

          {state.habits.length === 0 ? (
            <div className="glass-surface rounded-2xl p-5 text-xs text-slate-400">
              No habits tracked yet. Create a daily habit above—streaks roll over automatically each day.
            </div>
          ) : (
            state.habits.map((habit) => (
              <div
                key={habit.id}
                className="glass-surface rounded-2xl p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-medium text-white">{habit.title}</p>
                  <p className="text-[11px] text-slate-400">
                    Streak: {habit.streak} {habit.streak === 1 ? "day" : "days"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleHabit(habit)}
                    className={[
                      "rounded-xl px-3 py-1.5 text-xs font-medium transition-colors border",
                      habit.doneToday
                        ? "bg-emerald-500/20 border-emerald-400/35 text-emerald-200"
                        : "glass-pill text-slate-200 hover:text-white border-white/10",
                    ].join(" ")}
                  >
                    {habit.doneToday ? "Done Today" : "Check In"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        habits: prev.habits.filter((h) => h.id !== habit.id),
                      }))
                    }
                    className="text-xs text-slate-500 hover:text-rose-300 px-2 py-1"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "notes" && (
        <div className="space-y-3">
          <form onSubmit={addNote} className="glass-surface rounded-2xl p-4 space-y-2.5">
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title..."
              className="w-full rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-300/45"
            />
            <textarea
              rows={3}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Write a quick note, idea, or summary..."
              className="w-full rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-300/45"
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-sky-500/75 hover:bg-sky-500 transition-colors border border-white/15"
            >
              Save Note
            </button>
          </form>

          {state.notes.length === 0 ? (
            <div className="glass-surface rounded-2xl p-5 text-xs text-slate-400">
              No notes saved yet. Capture a note above.
            </div>
          ) : (
            state.notes.map((note) => (
              <div key={note.id} className="glass-surface rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-white">{note.title}</p>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-slate-400">{note.updatedAt}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          notes: prev.notes.filter((n) => n.id !== note.id),
                        }))
                      }
                      className="text-xs text-slate-500 hover:text-rose-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {note.body && (
                  <p className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {note.body}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "goals" && (
        <div className="space-y-3">
          <form onSubmit={addGoal} className="glass-surface rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="New personal milestone (e.g. Build NEXORA v1)..."
              className="flex-1 rounded-xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-300/45"
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-violet-500/75 to-sky-500/75 hover:from-violet-500 hover:to-sky-500 transition-all border border-white/15"
            >
              Add Milestone
            </button>
          </form>

          {state.goals.length === 0 ? (
            <div className="glass-surface rounded-2xl p-5 text-xs text-slate-400">
              No personal milestones yet. Track your long-term progress here.
            </div>
          ) : (
            state.goals.map((goal) => (
              <div key={goal.id} className="glass-surface rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-white">{goal.title}</p>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-violet-300">{goal.progress}%</span>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          goals: prev.goals.filter((g) => g.id !== goal.id),
                        }))
                      }
                      className="text-xs text-slate-500 hover:text-rose-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-400 to-sky-400 transition-all"
                    style={{ width: `${goal.progress}%` }}
                  />
                </div>
                <div className="flex gap-2">
                  {[0, 25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          goals: prev.goals.map((g) =>
                            g.id === goal.id ? { ...g, progress: pct } : g
                          ),
                        }))
                      }
                      className="rounded-lg glass-pill px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}