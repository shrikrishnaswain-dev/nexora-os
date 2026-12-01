"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ArrowRightIcon, ModuleIcon } from "@/components/Icons";
import { PwaManager } from "@/components/PwaManager";
import {
  DEFAULT_LOCAL_PROFILE,
  useWorkspace,
} from "@/components/WorkspaceContext";
import { filterModules } from "@/lib/modules";

interface DayActivity {
  key: string;
  label: string;
  minutes: number;
  isToday: boolean;
}

interface LiveStats {
  pendingTasks: number;
  totalTasks: number;
  habitsDone: number;
  totalHabits: number;
  masteredCards: number;
  totalCards: number;
  studyMinutes: number;
  novaMessages: number;
  last7Days: DayActivity[];
}

function buildLast7Days(sessions: { minutes?: number; date?: string }[]): DayActivity[] {
  const days: DayActivity[] = [];
  const now = new Date();

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const localStr = d.toLocaleDateString();
    const isoStr = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString(undefined, { weekday: "short" });

    const minutes = sessions.reduce((acc, s) => {
      const sDate = (s.date || "").trim();
      if (sDate === localStr || sDate === isoStr) {
        return acc + (s.minutes || 0);
      }
      return acc;
    }, 0);

    days.push({
      key: isoStr,
      label,
      minutes,
      isToday: offset === 0,
    });
  }

  return days;
}

export function DashboardOverview() {
  const { searchQuery, setSearchQuery, compactDensity, profile } =
    useWorkspace();
  const visibleModules = filterModules(searchQuery);
  const isFiltering = searchQuery.trim().length > 0;
  const hasCustomName =
    profile.name.trim() !== "" &&
    profile.name.trim() !== DEFAULT_LOCAL_PROFILE.name;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [stats, setStats] = useState<LiveStats>({
    pendingTasks: 0,
    totalTasks: 0,
    habitsDone: 0,
    totalHabits: 0,
    masteredCards: 0,
    totalCards: 0,
    studyMinutes: 0,
    novaMessages: 0,
    last7Days: buildLast7Days([]),
  });

  function loadStats() {
    try {
      const lifeRaw = localStorage.getItem("nexora.life.v1");
      const mindxRaw = localStorage.getItem("nexora.mindx.v1");
      const novaRaw = localStorage.getItem("nexora.nova.chat.v1");

      const life = lifeRaw ? JSON.parse(lifeRaw) : {};
      const mindx = mindxRaw ? JSON.parse(mindxRaw) : {};
      const nova = novaRaw ? JSON.parse(novaRaw) : [];

      const tasks = Array.isArray(life.tasks) ? life.tasks : [];
      const habits = Array.isArray(life.habits) ? life.habits : [];
      const cards = Array.isArray(mindx.cards) ? mindx.cards : [];
      const sessions = Array.isArray(mindx.sessions) ? mindx.sessions : [];

      setStats({
        pendingTasks: tasks.filter((t: { done?: boolean }) => !t.done).length,
        totalTasks: tasks.length,
        habitsDone: habits.filter((h: { doneToday?: boolean }) => h.doneToday).length,
        totalHabits: habits.length,
        masteredCards: cards.filter((c: { mastered?: boolean }) => c.mastered).length,
        totalCards: cards.length,
        studyMinutes: sessions.reduce((acc: number, s: { minutes?: number }) => acc + (s.minutes || 0), 0),
        novaMessages: Array.isArray(nova) ? nova.length : 0,
        last7Days: buildLast7Days(sessions),
      });
    } catch {}
  }

  useEffect(() => {
    loadStats();
  }, []);

  function handleExportBackup() {
    try {
      const payload = {
        version: "nexora-os-v1",
        exportedAt: new Date().toISOString(),
        life: JSON.parse(localStorage.getItem("nexora.life.v1") || "{}"),
        mindx: JSON.parse(localStorage.getItem("nexora.mindx.v1") || "{}"),
        nova: JSON.parse(localStorage.getItem("nexora.nova.chat.v1") || "[]"),
        profile: JSON.parse(localStorage.getItem("nexora.localProfile.v1") || "null"),
        engine: JSON.parse(localStorage.getItem("nexora.nova.engine.v1") || "null"),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nexora-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupNotice("Backup downloaded successfully.");
    } catch {
      setBackupNotice("Could not export backup.");
    }
  }

  function handleImportBackup(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        if (parsed.life) localStorage.setItem("nexora.life.v1", JSON.stringify(parsed.life));
        if (parsed.mindx) localStorage.setItem("nexora.mindx.v1", JSON.stringify(parsed.mindx));
        if (parsed.nova) localStorage.setItem("nexora.nova.chat.v1", JSON.stringify(parsed.nova));
        if (parsed.profile) {
          localStorage.setItem("nexora.localProfile.v1", JSON.stringify(parsed.profile));
          window.dispatchEvent(new Event("nexora-local-profile-change"));
        }
        if (parsed.engine) localStorage.setItem("nexora.nova.engine.v1", JSON.stringify(parsed.engine));
        loadStats();
        setBackupNotice("Workspace restored from backup.");
      } catch {
        setBackupNotice("Invalid backup JSON file.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  const maxDayMins = Math.max(60, ...stats.last7Days.map((d) => d.minutes));
  const weeklyTotalMins = stats.last7Days.reduce((acc, d) => acc + d.minutes, 0);

  return (
    <div className="space-y-7">
      {/* Calm Welcome Section */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full glass-pill px-3 py-1 text-[11px] font-medium text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-violet-300 to-sky-300" />
            <span>{profile.subtitle}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {hasCustomName ? `Welcome back, ${profile.name}` : "Welcome back"}
          </h1>

          <p className="text-sm leading-relaxed text-slate-400">
            Your unified personal OS for AI synthesis, daily execution, and active learning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <PwaManager />
          <Link
            href="/welcome"
            className="rounded-full glass-pill px-3 py-1.5 text-xs font-medium text-violet-200 hover:text-white transition-colors"
          >
            Landing Page
          </Link>
          <button
            type="button"
            onClick={handleExportBackup}
            className="rounded-full glass-pill px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white transition-colors"
          >
            Export Backup
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-full glass-pill px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
          >
            Restore
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportBackup}
            className="hidden"
          />
          {isFiltering && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="rounded-full px-3 py-1.5 text-xs font-medium text-sky-200 bg-sky-400/15 border border-sky-300/25 hover:bg-sky-400/25 transition-colors"
            >
              Reset filter
            </button>
          )}
        </div>
      </section>

      {backupNotice && (
        <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200 flex items-center justify-between">
          <span>{backupNotice}</span>
          <button
            type="button"
            onClick={() => setBackupNotice(null)}
            className="text-sky-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Live Workspace Pulse */}
      <section
        aria-label="Today's workspace pulse"
        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
      >
        <Link href="/modules/life" className="glass-surface rounded-2xl p-4 hover:border-white/20 transition-colors">
          <p className="text-[11px] font-medium text-slate-400">Pending Tasks</p>
          <p className="mt-1 text-xl font-semibold text-white">
            {stats.pendingTasks}
            <span className="text-xs font-normal text-slate-500"> / {stats.totalTasks}</span>
          </p>
        </Link>

        <Link href="/modules/life" className="glass-surface rounded-2xl p-4 hover:border-white/20 transition-colors">
          <p className="text-[11px] font-medium text-slate-400">Habits Today</p>
          <p className="mt-1 text-xl font-semibold text-white">
            {stats.habitsDone}
            <span className="text-xs font-normal text-slate-500"> / {stats.totalHabits}</span>
          </p>
        </Link>

        <Link href="/modules/mindx" className="glass-surface rounded-2xl p-4 hover:border-white/20 transition-colors">
          <p className="text-[11px] font-medium text-slate-400">Cards Mastered</p>
          <p className="mt-1 text-xl font-semibold text-white">
            {stats.masteredCards}
            <span className="text-xs font-normal text-slate-500"> / {stats.totalCards}</span>
          </p>
        </Link>

        <Link href="/modules/mindx" className="glass-surface rounded-2xl p-4 hover:border-white/20 transition-colors">
          <p className="text-[11px] font-medium text-slate-400">Study Logged</p>
          <p className="mt-1 text-xl font-semibold text-white">
            {stats.studyMinutes}
            <span className="text-xs font-normal text-slate-500"> min</span>
          </p>
        </Link>
      </section>

      {/* 7-Day Study Momentum Chart */}
      <section
        aria-label="7-day study momentum"
        className="glass-surface rounded-2xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">7-Day Study Momentum</h2>
            <p className="text-xs text-slate-400">
              Daily focus minutes logged from MINDX Pomodoro &amp; Study Log
            </p>
          </div>
          <span className="rounded-full glass-pill px-3 py-1 text-xs font-medium text-sky-300">
            {weeklyTotalMins} min this week
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-28 pt-3">
          {stats.last7Days.map((day) => {
            const pct = day.minutes > 0 ? Math.max(14, Math.round((day.minutes / maxDayMins) * 100)) : 6;
            return (
              <div key={day.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[10px] font-mono text-slate-400">
                  {day.minutes > 0 ? `${day.minutes}m` : ""}
                </span>
                <div className="w-full max-w-[36px] h-16 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-end overflow-hidden p-0.5">
                  <div
                    style={{ height: `${pct}%` }}
                    className={[
                      "w-full rounded-lg transition-all duration-500",
                      day.minutes > 0
                        ? day.isToday
                          ? "bg-gradient-to-t from-indigo-500 to-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.4)]"
                          : "bg-gradient-to-t from-violet-500/70 to-indigo-400/80"
                        : "bg-white/[0.06]",
                    ].join(" ")}
                  />
                </div>
                <span
                  className={[
                    "text-[11px] font-medium",
                    day.isToday ? "text-sky-300" : "text-slate-400",
                  ].join(" ")}
                >
                  {day.isToday ? "Today" : day.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Consistent Two-Column Desktop Grid of Glass Module Cards */}
      {visibleModules.length > 0 ? (
        <section
          aria-label="NEXORA modules"
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {visibleModules.map((mod) => (
            <Link
              key={mod.slug}
              href={`/modules/${mod.slug}`}
              className={[
                "glass-card group rounded-2xl flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60",
                mod.accentHoverBorder,
                compactDensity ? "p-4 min-h-[144px]" : "p-5 min-h-[164px]",
              ].join(" ")}
            >
              <div
                aria-hidden="true"
                className={[
                  "pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br opacity-50 group-hover:opacity-80 transition-opacity duration-300",
                  mod.accentGradient,
                ].join(" ")}
              />

              <div className="relative space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={[
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]",
                        mod.iconBg,
                        mod.iconColor,
                      ].join(" ")}
                    >
                      <ModuleIcon slug={mod.slug} className="h-4.5 w-4.5" />
                    </span>

                    <div className="min-w-0">
                      <h2 className="text-base font-semibold tracking-tight text-white leading-tight">
                        {mod.name}
                      </h2>
                      <p className="text-xs font-medium text-slate-400">
                        {mod.tagline}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium text-slate-300/85 bg-white/[0.04] border border-white/[0.08]">
                    <span
                      className={["h-1.5 w-1.5 rounded-full", mod.accentDot].join(
                        " "
                      )}
                    />
                    {mod.category}
                  </span>
                </div>

                <p className="text-[13px] leading-snug text-slate-300/80 line-clamp-2">
                  {mod.description}
                </p>
              </div>

              <div className="relative mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                <span className="text-slate-400/90">
                  {mod.slug === "nova-ai"
                    ? `${stats.novaMessages} saved messages`
                    : mod.slug === "life"
                    ? `${stats.pendingTasks} pending · ${stats.habitsDone}/${stats.totalHabits} habits`
                    : `${stats.masteredCards}/${stats.totalCards} mastered · ${stats.studyMinutes}m`}
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-200 group-hover:text-white transition-colors">
                  Open
                  <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </section>
      ) : (
        <section className="glass-surface rounded-2xl p-8 text-center space-y-3">
          <p className="text-base font-medium text-white">
            No modules match &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-sm text-slate-400">
            Try searching for NOVA AI, LIFE, or MINDX.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="rounded-full px-4 py-2 text-xs font-medium glass-pill text-white hover:bg-white/[0.1] transition-colors"
            >
              Show all modules
            </button>
          </div>
        </section>
      )}
    </div>
  );
}