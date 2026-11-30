export type ActiveModuleSlug = "nova-ai" | "life" | "mindx";

export type DeferredModuleSlug = "cineverse" | "pocketiq" | "levelup";

export type ModuleSlug = ActiveModuleSlug | DeferredModuleSlug;

export interface NexoraModule {
  slug: ModuleSlug;
  name: string;
  tagline: string;
  description: string;
  category: string;
  statusLabel: string;
  accentGradient: string;
  accentDot: string;
  accentHoverBorder: string;
  iconBg: string;
  iconColor: string;
  keywords: string[];
}

export const NEXORA_MODULES: readonly NexoraModule[] = [
  {
    slug: "nova-ai",
    name: "NOVA AI",
    tagline: "AI Assistant",
    description:
      "Your central local AI assistant for quick answers, drafting, context, and daily synthesis.",
    category: "Assistant",
    statusLabel: "Active Core",
    accentGradient: "from-violet-400/22 via-indigo-400/10 to-transparent",
    accentDot: "bg-violet-300",
    accentHoverBorder: "hover:border-violet-300/25",
    iconBg: "from-violet-400/20 to-indigo-400/15",
    iconColor: "text-violet-200",
    keywords: ["ai", "assistant", "chat", "drafting", "synthesis", "local", "nova"],
  },
  {
    slug: "life",
    name: "LIFE",
    tagline: "Tasks, Habits & Progress",
    description:
      "Organize daily tasks, reminders, notes, habits, and personal goal milestones in one place.",
    category: "Daily",
    statusLabel: "Active Core",
    accentGradient: "from-sky-300/20 via-blue-400/10 to-transparent",
    accentDot: "bg-sky-300",
    accentHoverBorder: "hover:border-sky-300/25",
    iconBg: "from-sky-300/20 to-blue-400/15",
    iconColor: "text-sky-200",
    keywords: [
      "tasks",
      "reminders",
      "notes",
      "habits",
      "goals",
      "progress",
      "milestones",
      "daily",
      "life",
    ],
  },
  {
    slug: "mindx",
    name: "MINDX",
    tagline: "Study & Mastery",
    description:
      "Guided learning, flashcards, quizzes, and study progress tracking.",
    category: "Learning",
    statusLabel: "Active Core",
    accentGradient: "from-indigo-400/22 via-violet-400/10 to-transparent",
    accentDot: "bg-indigo-300",
    accentHoverBorder: "hover:border-indigo-300/25",
    iconBg: "from-indigo-400/20 to-violet-400/15",
    iconColor: "text-indigo-200",
    keywords: [
      "ai tutor",
      "learning",
      "quizzes",
      "flashcards",
      "study",
      "progress",
      "tracking",
      "milestones",
      "mindx",
    ],
  },
] as const;

export function getModuleBySlug(slug: string): NexoraModule | undefined {
  return NEXORA_MODULES.find((mod) => mod.slug === slug);
}

export function filterModules(query: string): readonly NexoraModule[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return NEXORA_MODULES;

  return NEXORA_MODULES.filter((mod) => {
    return (
      mod.name.toLowerCase().includes(normalized) ||
      mod.tagline.toLowerCase().includes(normalized) ||
      mod.description.toLowerCase().includes(normalized) ||
      mod.category.toLowerCase().includes(normalized) ||
      mod.keywords.some((kw) => kw.includes(normalized))
    );
  });
}
