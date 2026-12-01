"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  CloseIcon,
  HomeGridIcon,
  ModuleIcon,
  NexoraLogoIcon,
  SearchIcon,
  SidebarToggleIcon,
  SlidersIcon,
} from "@/components/Icons";
import {
  getProfileInitials,
  useWorkspace,
  WorkspaceProvider,
} from "@/components/WorkspaceContext";
import { filterModules, getModuleBySlug, NEXORA_MODULES } from "@/lib/modules";

function ShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    searchQuery,
    setSearchQuery,
    reducedMotion,
    setReducedMotion,
    compactDensity,
    setCompactDensity,
    profile,
    updateProfile,
    resetProfile,
  } = useWorkspace();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeModal, setActiveModal] = useState<"preferences" | "profile" | null>(
    null
  );
  const [draftName, setDraftName] = useState(profile.name);
  const [draftSubtitle, setDraftSubtitle] = useState(profile.subtitle);
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);

  const mobileMenuOpen = mobileMenuPath === pathname;

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const activeSlug = pathname.startsWith("/modules/")
    ? pathname.replace("/modules/", "")
    : null;
  const activeModule = activeSlug ? getModuleBySlug(activeSlug) : undefined;
  const matchingModules = filterModules(searchQuery);
  const profileInitials = getProfileInitials(profile.name);

  function openProfileModal() {
    setDraftName(profile.name);
    setDraftSubtitle(profile.subtitle);
    setProfileSavedNotice(false);
    setActiveModal("profile");
  }

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    updateProfile({ name: draftName, subtitle: draftSubtitle });
    setProfileSavedNotice(true);
  }

  function handleResetProfile() {
    resetProfile();
    setDraftName("Personal Workspace");
    setDraftSubtitle("Local Profile");
    setProfileSavedNotice(true);
  }

  // Cmd/Ctrl+K shortcut to focus search, Escape to close overlays
  useEffect(() => {
    function handleKeyDown(e: globalThis.KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setSearchFocused(false);
        setMobileMenuPath(null);
        setActiveModal(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Dismiss search dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && matchingModules.length > 0) {
      router.push(`/modules/${matchingModules[0].slug}`);
      setSearchFocused(false);
    }
  }

  if (pathname === "/welcome") { return <>{children}</>; }
    const showSearchDropdown =
    searchFocused && searchQuery.trim().length > 0;

  return (
    <div className="relative min-h-screen md:h-screen md:overflow-hidden flex bg-[#080B18] text-slate-100">
      {/* Subtle, low-contrast flowing violet and ice-blue ambient field */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="ambient-orb-ice absolute -top-[24%] -left-[12%] h-[680px] w-[680px] rounded-full" />
        <div className="ambient-orb-violet absolute -bottom-[26%] -right-[10%] h-[700px] w-[700px] rounded-full" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 75% 45% at 50% 0%, rgba(125, 211, 252, 0.035), transparent 70%)",
          }}
        />
      </div>

      {/* Mobile drawer backdrop */}
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuPath(null)}
          className="fixed inset-0 z-30 bg-black/55 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Minimal Responsive Sidebar */}
      <aside
        aria-label="Workspace navigation"
        className={[
          "glass-sidebar fixed inset-y-0 left-0 z-40 flex flex-col shrink-0 border-r transition-[width,transform] duration-250 ease-out md:relative md:inset-auto md:h-full md:translate-x-0",
          sidebarCollapsed ? "w-64 md:w-[76px]" : "w-64 md:w-60 lg:w-64",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        {/* Brand Row */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-white/[0.07]">
          <Link
            href="/"
            className="flex items-center gap-3 min-w-0 group focus:outline-none"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] group-hover:border-white/20 transition-colors">
              <NexoraLogoIcon className="h-5 w-5" />
            </span>
            {!sidebarCollapsed && (
              <div className="flex flex-col leading-none">
                <span className="text-sm font-semibold tracking-[0.16em] text-white">
                  NEXORA
                </span>
                <span className="mt-1 text-[10px] font-medium tracking-wider text-slate-400">
                  WORKSPACE
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden md:flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <SidebarToggleIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuPath(null)}
            aria-label="Close sidebar"
            className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div className="space-y-1">
            <Link
              href="/"
              className={[
                "relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                pathname === "/"
                  ? "glass-nav-active text-white"
                  : "text-slate-300/75 hover:text-white hover:bg-white/[0.045] border border-transparent",
                sidebarCollapsed ? "md:justify-center md:px-0" : "",
              ].join(" ")}
              title="Overview"
            >
              <HomeGridIcon className="h-4 w-4 shrink-0 text-sky-300" />
              {!sidebarCollapsed && <span className="flex-1">Overview</span>}
              {!sidebarCollapsed && pathname === "/" && (
                <span className="h-1.5 w-1.5 rounded-full bg-sky-300/90 shadow-[0_0_8px_rgba(125,211,252,0.6)]" />
              )}
            </Link>
          </div>

          <div className="space-y-1.5">
            {!sidebarCollapsed && (
              <p className="px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400/75">
                Modules
              </p>
            )}
            <div className="space-y-1">
              {NEXORA_MODULES.map((mod) => {
                const isActive = pathname === `/modules/${mod.slug}`;
                return (
                  <Link
                    key={mod.slug}
                    href={`/modules/${mod.slug}`}
                    title={mod.name}
                    className={[
                      "relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all",
                      isActive
                        ? "glass-nav-active text-white"
                        : "text-slate-300/75 hover:text-white hover:bg-white/[0.045] border border-transparent",
                      sidebarCollapsed ? "md:justify-center md:px-0" : "",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br border border-white/10",
                        mod.iconBg,
                        mod.iconColor,
                      ].join(" ")}
                    >
                      <ModuleIcon slug={mod.slug} className="h-3.5 w-3.5" />
                    </span>
                    {!sidebarCollapsed && (
                      <span className="flex-1 truncate font-medium">
                        {mod.name}
                      </span>
                    )}
                    {!sidebarCollapsed && isActive && (
                      <span
                        className={[
                          "h-1.5 w-1.5 rounded-full opacity-90",
                          mod.accentDot,
                        ].join(" ")}
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Bottom Preferences & Editable Local Profile */}
        <div className="p-3 border-t border-white/[0.07] space-y-2">
          <button
            type="button"
            onClick={() => setActiveModal("preferences")}
            title="Preferences"
            className={[
              "w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-300/75 hover:text-white hover:bg-white/[0.05] transition-colors",
              sidebarCollapsed ? "md:justify-center md:px-0" : "",
            ].join(" ")}
          >
            <SlidersIcon className="h-4 w-4 shrink-0 text-slate-400" />
            {!sidebarCollapsed && <span>Preferences</span>}
          </button>

          <button
            type="button"
            onClick={openProfileModal}
            title="Edit local profile"
            className={[
              "w-full flex items-center gap-3 rounded-2xl p-2 bg-white/[0.035] hover:bg-white/[0.07] border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-colors text-left",
              sidebarCollapsed ? "md:justify-center md:p-1.5" : "",
            ].join(" ")}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-400/55 to-sky-400/55 text-xs font-semibold text-white ring-1 ring-white/20">
              {profileInitials}
            </span>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-white">
                  {profile.name}
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  {profile.subtitle}
                </p>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 md:h-full md:overflow-hidden">
        {/* Top Glass Bar */}
        <header className="sticky top-0 md:static shrink-0 z-30 flex h-16 items-center justify-between gap-4 px-4 sm:px-8 border-b border-white/[0.06] bg-[#080B18]/92 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuPath(pathname)}
              aria-label="Open navigation menu"
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl glass-pill text-slate-200 hover:text-white transition-colors"
            >
              <SidebarToggleIcon className="h-4 w-4" />
            </button>

            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <Link
                href="/"
                className="hover:text-slate-200 transition-colors font-medium"
              >
                NEXORA
              </Link>
              <span className="text-slate-600">/</span>
              <span className="text-slate-200 font-medium truncate">
                {activeModule ? activeModule.name : "Overview"}
              </span>
            </div>
          </div>

          {/* Simple Search Bar + Profile Avatar */}
          <div className="flex items-center gap-3 flex-1 sm:flex-initial justify-end">
            <div ref={searchContainerRef} className="relative w-full max-w-xs sm:w-72">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search modules..."
                aria-label="Search modules"
                className="w-full h-9 rounded-full pl-9 pr-14 text-sm text-white placeholder:text-slate-400/80 bg-white/[0.045] border border-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] focus:outline-none focus:border-sky-300/40 focus:bg-white/[0.07] transition-all"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-white"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 items-center rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  Ctrl+K
                </kbd>
              )}

              {/* Quick-jump results dropdown when searching from a module page */}
              {showSearchDropdown && (
                <div className="glass-surface absolute left-0 right-0 mt-2 rounded-2xl p-1.5 shadow-2xl z-50">
                  {matchingModules.length > 0 ? (
                    matchingModules.map((mod) => (
                      <Link
                        key={mod.slug}
                        href={`/modules/${mod.slug}`}
                        onClick={() => setSearchFocused(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-white/[0.08] transition-colors"
                      >
                        <span className="font-medium text-white">{mod.name}</span>
                        <span className="text-xs text-slate-400">{mod.tagline}</span>
                      </Link>
                    ))
                  ) : (
                    <p className="px-3 py-2 text-xs text-slate-400">
                      No matching modules.
                    </p>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openProfileModal}
              aria-label="Open local profile"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full glass-pill text-xs font-semibold text-white hover:border-white/25 transition-colors"
            >
              {profileInitials}
            </button>
          </div>
        </header>

        {/* Smooth Page Transition Container */}
        <main className="flex-1 md:overflow-y-auto px-4 sm:px-8 pt-7 pb-24 md:pb-7">
          <div className="max-w-5xl w-full mx-auto">
            <div key={pathname} className="page-enter">
              {children}
            </div>
          </div>
        </main>

        {/* Mobile Bottom Navigation Dock */}
        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-white/[0.08] bg-[#080B18]/92 backdrop-blur-xl px-2 py-1.5"
        >
          <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
            <Link
              href="/"
              className={[
                "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors",
                pathname === "/"
                  ? "bg-white/[0.09] text-sky-300"
                  : "text-slate-400 hover:text-white",
              ].join(" ")}
            >
              <HomeGridIcon className="h-4 w-4" />
              <span>Overview</span>
            </Link>
            {NEXORA_MODULES.map((mod) => {
              const isActive = pathname === `/modules/${mod.slug}`;
              return (
                <Link
                  key={mod.slug}
                  href={`/modules/${mod.slug}`}
                  className={[
                    "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors",
                    isActive
                      ? "bg-white/[0.09] text-white"
                      : "text-slate-400 hover:text-white",
                  ].join(" ")}
                >
                  <ModuleIcon slug={mod.slug} className={`h-4 w-4 ${isActive ? mod.iconColor : ""}`} />
                  <span className="truncate">{mod.name}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Lightweight Preferences / Editable Local Profile Modal */}
      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            activeModal === "preferences"
              ? "Workspace Preferences"
              : "Local Profile"
          }
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="glass-surface w-full max-w-md rounded-3xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                {activeModal === "preferences"
                  ? "Workspace Preferences"
                  : "Local Profile"}
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/[0.08] text-slate-400 hover:text-white transition-colors"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            {activeModal === "preferences" ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] border border-white/[0.08] px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-white">
                      Ambient Gradient Motion
                    </p>
                    <p className="text-xs text-slate-400">
                      Gentle drift across violet and ice-blue tones
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!reducedMotion}
                    onClick={() => setReducedMotion(!reducedMotion)}
                    className={[
                      "relative h-6 w-11 rounded-full transition-colors border border-white/15",
                      !reducedMotion ? "bg-sky-400/60" : "bg-white/10",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "block h-4 w-4 rounded-full bg-white transition-transform",
                        !reducedMotion ? "translate-x-5.5" : "translate-x-1",
                      ].join(" ")}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] border border-white/[0.08] px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-white">
                      Compact Card Density
                    </p>
                    <p className="text-xs text-slate-400">
                      Tighter vertical spacing on module overview cards
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={compactDensity}
                    onClick={() => setCompactDensity(!compactDensity)}
                    className={[
                      "relative h-6 w-11 rounded-full transition-colors border border-white/15",
                      compactDensity ? "bg-violet-400/60" : "bg-white/10",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "block h-4 w-4 rounded-full bg-white transition-transform",
                        compactDensity ? "translate-x-5.5" : "translate-x-1",
                      ].join(" ")}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-white/[0.02] border border-dashed border-white/[0.1] px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-300">
                      Cloud Sync
                    </p>
                    <p className="text-xs text-slate-500">
                      Local browser storage active
                    </p>
                  </div>
                  <span className="rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-white/[0.05] text-slate-400 border border-white/10">
                    Placeholder
                  </span>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="flex items-center gap-4 rounded-2xl bg-white/[0.035] border border-white/[0.08] p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-400/65 to-sky-400/65 text-sm font-semibold text-white ring-1 ring-white/25">
                    {getProfileInitials(draftName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {draftName.trim() || "Personal Workspace"}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {draftSubtitle.trim() || "Local Profile"}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Display Name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      maxLength={32}
                      value={draftName}
                      onChange={(e) => {
                        setDraftName(e.target.value);
                        setProfileSavedNotice(false);
                      }}
                      placeholder="Personal Workspace"
                      className="w-full rounded-xl bg-white/[0.045] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-300/45"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-subtitle"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Workspace Label
                    </label>
                    <input
                      id="profile-subtitle"
                      type="text"
                      maxLength={36}
                      value={draftSubtitle}
                      onChange={(e) => {
                        setDraftSubtitle(e.target.value);
                        setProfileSavedNotice(false);
                      }}
                      placeholder="Local Profile"
                      className="w-full rounded-xl bg-white/[0.045] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-300/45"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-400">
                  Saved locally in your browser&apos;s storage. No account or cloud service is used.
                </p>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleResetProfile}
                    className="rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                  >
                    Reset
                  </button>
                  <div className="flex items-center gap-2">
                    {profileSavedNotice && (
                      <span className="text-xs text-sky-300">Saved</span>
                    )}
                    <button
                      type="submit"
                      className="rounded-full px-4 py-1.5 text-xs font-medium glass-pill text-white hover:bg-white/[0.12] transition-colors"
                    >
                      Save Profile
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <ShellInner>{children}</ShellInner>
    </WorkspaceProvider>
  );
}
