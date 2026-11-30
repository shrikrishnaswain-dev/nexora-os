"use client";

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export interface LocalProfile {
  name: string;
  subtitle: string;
}

export const DEFAULT_LOCAL_PROFILE: LocalProfile = {
  name: "Personal Workspace",
  subtitle: "Local Profile",
};

const PROFILE_STORAGE_KEY = "nexora.localProfile.v1";
const PROFILE_EVENT = "nexora-local-profile-change";

let cachedRaw: string | null | undefined = undefined;
let cachedProfile: LocalProfile = DEFAULT_LOCAL_PROFILE;

function subscribeProfile(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PROFILE_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(PROFILE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(PROFILE_EVENT, onStoreChange);
  };
}

function getProfileSnapshot(): LocalProfile {
  if (typeof window === "undefined") {
    return DEFAULT_LOCAL_PROFILE;
  }
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedProfile;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedProfile = DEFAULT_LOCAL_PROFILE;
      return cachedProfile;
    }
    const parsed = JSON.parse(raw) as Partial<LocalProfile>;
    const name =
      typeof parsed.name === "string" && parsed.name.trim()
        ? parsed.name.trim()
        : DEFAULT_LOCAL_PROFILE.name;
    const subtitle =
      typeof parsed.subtitle === "string" && parsed.subtitle.trim()
        ? parsed.subtitle.trim()
        : DEFAULT_LOCAL_PROFILE.subtitle;
    cachedProfile = { name, subtitle };
    return cachedProfile;
  } catch {
    return DEFAULT_LOCAL_PROFILE;
  }
}

function getServerProfileSnapshot(): LocalProfile {
  return DEFAULT_LOCAL_PROFILE;
}

export function getProfileInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NX";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

interface WorkspaceContextValue {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  reducedMotion: boolean;
  setReducedMotion: (value: boolean) => void;
  compactDensity: boolean;
  setCompactDensity: (value: boolean) => void;
  profile: LocalProfile;
  updateProfile: (next: LocalProfile) => void;
  resetProfile: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [compactDensity, setCompactDensity] = useState(false);

  const profile = useSyncExternalStore(
    subscribeProfile,
    getProfileSnapshot,
    getServerProfileSnapshot
  );

  function updateProfile(next: LocalProfile) {
    const sanitized: LocalProfile = {
      name: next.name.trim() || DEFAULT_LOCAL_PROFILE.name,
      subtitle: next.subtitle.trim() || DEFAULT_LOCAL_PROFILE.subtitle,
    };
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          PROFILE_STORAGE_KEY,
          JSON.stringify(sanitized)
        );
      } catch {
        // Ignore storage quota errors in restricted environments
      }
      window.dispatchEvent(new Event(PROFILE_EVENT));
    }
  }

  function resetProfile() {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(PROFILE_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      window.dispatchEvent(new Event(PROFILE_EVENT));
    }
  }

  return (
    <WorkspaceContext.Provider
      value={{
        searchQuery,
        setSearchQuery,
        reducedMotion,
        setReducedMotion,
        compactDensity,
        setCompactDensity,
        profile,
        updateProfile,
        resetProfile,
      }}
    >
      <div data-motion={reducedMotion ? "reduced" : "fluid"} className="min-h-screen">
        {children}
      </div>
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within WorkspaceProvider");
  }
  return ctx;
}
