import type { SVGProps } from "react";
import type { ModuleSlug } from "@/lib/modules";

type IconProps = SVGProps<SVGSVGElement>;

export function NexoraLogoIcon({ className = "h-5 w-5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="nexora-prism" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="55%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
      </defs>
      <rect
        x="2.75"
        y="2.75"
        width="18.5"
        height="18.5"
        rx="6"
        stroke="url(#nexora-prism)"
        strokeWidth="1.5"
      />
      <path
        d="M8.5 15.5V8.5L15.5 15.5V8.5"
        stroke="url(#nexora-prism)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HomeGridIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true" {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </svg>
  );
}

export function SearchIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true" {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" strokeLinecap="round" />
    </svg>
  );
}

export function SidebarToggleIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true" {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <path d="M9.5 4.5v15" />
    </svg>
  );
}

export function SlidersIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true" {...props}>
      <path d="M4 7h16M4 17h16" strokeLinecap="round" />
      <circle cx="9" cy="7" r="2.2" fill="#050814" />
      <circle cx="15" cy="17" r="2.2" fill="#050814" />
    </svg>
  );
}

export function ArrowRightIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true" {...props}>
      <path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ArrowLeftIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true" {...props}>
      <path d="M19 12H5M10.5 6.5L5 12l5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CloseIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true" {...props}>
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  );
}

export function CheckIcon({ className = "h-3.5 w-3.5", ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true" {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ModuleIcon({
  slug,
  className = "h-5 w-5",
}: {
  slug: ModuleSlug;
  className?: string;
}) {
  switch (slug) {
    case "nova-ai":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path
            d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6-5.6-1.9 5.6-1.9L12 3.5z"
            strokeLinejoin="round"
          />
          <circle cx="18.5" cy="5.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "life":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" />
          <path d="M12 8.5v3.8l2.6 1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "mindx":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <rect x="4.5" y="4.5" width="15" height="15" rx="3.5" />
          <path d="M8.5 9.5h7M8.5 13h5M8.5 16.5h3" strokeLinecap="round" />
        </svg>
      );
    case "cineverse":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <rect x="3.5" y="5.5" width="17" height="13" rx="3" />
          <path d="M10.2 9.5l4.8 2.5-4.8 2.5V9.5z" strokeLinejoin="round" />
        </svg>
      );
    case "pocketiq":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <rect x="3.5" y="6" width="17" height="12" rx="3" />
          <path d="M15.5 12h5" strokeLinecap="round" />
          <circle cx="16" cy="12" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "levelup":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M5 16.5l5-5 3.5 3.5L19 9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15 9h4v4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
