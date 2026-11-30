import Link from "next/link";

export default function WelcomeLandingPage() {
  return (
    <div className="min-h-screen bg-[#080B18] text-[#F8FAFC] relative overflow-hidden">
      {/* Subtle 8% ambient radial glows per Obsidian Cybernetic OS spec */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(99,102,241,0.12),transparent_42%),radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.10),transparent_40%),radial-gradient(circle_at_50%_85%,rgba(6,182,212,0.08),transparent_45%)]"
      />

      {/* Top Navigation */}
      <header className="relative z-10 max-w-6xl mx-auto px-6 py-5 flex items-center justify-between border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <span className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] flex items-center justify-center font-bold text-sm text-white shadow-[0_0_16px_rgba(99,102,241,0.45)]">
            N
          </span>
          <div>
            <span className="font-semibold tracking-tight text-white">NEXORA OS</span>
            <span className="ml-2 rounded-full bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 px-2 py-0.5 font-mono text-[10px] text-[#A78BFA]">
              v2.0 LOCAL
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="#architecture"
            className="hidden sm:inline-block text-xs font-medium text-[#94A3B8] hover:text-white transition-colors"
          >
            Modules
          </a>
          <a
            href="#privacy"
            className="hidden sm:inline-block text-xs font-medium text-[#94A3B8] hover:text-white transition-colors"
          >
            Zero-Cloud Privacy
          </a>
          <Link
            href="/"
            className="rounded-lg px-4 py-2 text-xs font-medium text-white bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] shadow-[0_0_16px_rgba(99,102,241,0.4)] hover:brightness-110 active:scale-[0.98] transition-all"
          >
            Launch Workspace
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 max-w-6xl mx-auto px-6 pt-16 pb-24 space-y-24">
        <section className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#8B5CF6]/12 border border-white/10 px-3.5 py-1 text-xs font-medium text-[#A78BFA]">
            <span className="h-2 w-2 rounded-full bg-[#06B6D4] animate-pulse" />
            <span className="font-mono tracking-wide">LOCAL NEURAL WORKSPACE · ZERO API COST</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-[-0.02em] leading-[1.15] text-[#F8FAFC]">
            Your Autonomous Personal OS for{" "}
            <span className="bg-gradient-to-r from-[#C0C1FF] via-[#D0BCFF] to-[#4CD7F6] bg-clip-text text-transparent">
              AI, Execution &amp; Mastery
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-2xl mx-auto">
            NEXORA unifies a local Ollama-powered AI copilot, daily task &amp; habit execution, and active flashcard learning into one private cybernetic command center stored 100% on your machine.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/"
              className="rounded-lg px-6 py-3 text-sm font-semibold text-white bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] shadow-[0_0_20px_rgba(99,102,241,0.45)] hover:brightness-110 active:scale-[0.98] transition-all"
            >
              Launch Workspace →
            </Link>
            <Link
              href="/modules/nova-ai"
              className="rounded-lg px-6 py-3 text-sm font-medium text-[#E0E1F5] bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] transition-colors"
            >
              Open NOVA AI Copilot
            </Link>
          </div>

          {/* Telemetry Strip */}
          <div className="pt-6 grid grid-cols-3 gap-3 max-w-xl mx-auto">
            <div className="rounded-xl bg-[#12182E]/60 border border-white/[0.08] px-3 py-2.5">
              <p className="font-mono text-xs text-[#4CD7F6]">100% LOCAL</p>
              <p className="text-[11px] text-[#94A3B8] mt-0.5">Browser + Ollama</p>
            </div>
            <div className="rounded-xl bg-[#12182E]/60 border border-white/[0.08] px-3 py-2.5">
              <p className="font-mono text-xs text-[#C0C1FF]">0ms CLOUD</p>
              <p className="text-[11px] text-[#94A3B8] mt-0.5">Offline Ready</p>
            </div>
            <div className="rounded-xl bg-[#12182E]/60 border border-white/[0.08] px-3 py-2.5">
              <p className="font-mono text-xs text-[#D0BCFF]">JSON PORTABLE</p>
              <p className="text-[11px] text-[#94A3B8] mt-0.5">1-Click Backup</p>
            </div>
          </div>
        </section>

        {/* 3-Column Bento Module Grid */}
        <section id="architecture" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="font-mono text-xs text-[#4CD7F6] uppercase tracking-wider">
                Core Architecture
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white mt-1">
                Three Synchronized Modules
              </h2>
            </div>
            <p className="text-xs text-[#94A3B8]">
              Cross-module context lets NOVA AI read your live tasks and study decks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* NOVA AI */}
            <div className="rounded-2xl bg-[#12182E]/55 backdrop-blur-xl border border-white/[0.08] hover:border-[#6366F1]/40 p-6 flex flex-col justify-between space-y-6 transition-all">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 px-2.5 py-0.5 font-mono text-[11px] text-[#A78BFA]">
                    MODULE 01
                  </span>
                  <span className="h-2 w-2 rounded-full bg-[#06B6D4]" />
                </div>
                <h3 className="text-lg font-semibold text-white">NOVA AI Assistant</h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Context-aware local intelligence powered by Ollama (<code className="font-mono text-xs text-[#C0C1FF]">llama3.2</code>). Summarizes pending tasks, quizzes weak flashcards, and drafts daily plans offline.
                </p>
              </div>
              <Link
                href="/modules/nova-ai"
                className="text-xs font-medium text-[#C0C1FF] hover:text-white transition-colors"
              >
                Launch NOVA AI →
              </Link>
            </div>

            {/* LIFE */}
            <div className="rounded-2xl bg-[#12182E]/55 backdrop-blur-xl border border-white/[0.08] hover:border-[#6366F1]/40 p-6 flex flex-col justify-between space-y-6 transition-all">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#6366F1]/15 border border-[#6366F1]/30 px-2.5 py-0.5 font-mono text-[11px] text-[#C0C1FF]">
                    MODULE 02
                  </span>
                  <span className="h-2 w-2 rounded-full bg-[#6366F1]" />
                </div>
                <h3 className="text-lg font-semibold text-white">LIFE Execution</h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  High-clarity daily tasks, habit streaks, scratchpad notes, and milestone progress tracking without bloated cloud sync delays.
                </p>
              </div>
              <Link
                href="/modules/life"
                className="text-xs font-medium text-[#C0C1FF] hover:text-white transition-colors"
              >
                Open LIFE →
              </Link>
            </div>

            {/* MINDX */}
            <div className="rounded-2xl bg-[#12182E]/55 backdrop-blur-xl border border-white/[0.08] hover:border-[#6366F1]/40 p-6 flex flex-col justify-between space-y-6 transition-all">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#06B6D4]/15 border border-[#06B6D4]/30 px-2.5 py-0.5 font-mono text-[11px] text-[#4CD7F6]">
                    MODULE 03
                  </span>
                  <span className="h-2 w-2 rounded-full bg-[#8B5CF6]" />
                </div>
                <h3 className="text-lg font-semibold text-white">MINDX Learning</h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Active recall flashcards, self-testing practice quizzes, and focused study session logging engineered for exam preparation.
                </p>
              </div>
              <Link
                href="/modules/mindx"
                className="text-xs font-medium text-[#4CD7F6] hover:text-white transition-colors"
              >
                Open MINDX →
              </Link>
            </div>
          </div>
        </section>

        {/* Privacy-First Footer */}
        <footer
          id="privacy"
          className="rounded-2xl bg-[#0D1122]/80 border border-white/[0.08] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="text-sm font-semibold text-white">
              Sovereign Local-First Storage
            </p>
            <p className="text-xs text-[#94A3B8]">
              Zero tracking, zero cloud lock-in. All tasks, flashcards, and AI chats stay in your browser with instant JSON backup &amp; restore.
            </p>
          </div>
          <Link
            href="/"
            className="shrink-0 rounded-lg px-4 py-2 text-xs font-medium text-white bg-white/[0.06] border border-white/15 hover:bg-white/[0.12] transition-colors"
          >
            Enter NEXORA OS
          </Link>
        </footer>
      </main>
    </div>
  );
}