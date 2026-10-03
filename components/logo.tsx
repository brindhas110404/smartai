import { cn } from "@/lib/utils";

// SmartAI mark: one input splitting into three routes, with the chosen route lit.
export const LogoMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("h-8 w-8", className)}>
    <path
      d="M8 16 C 15 16, 15 6, 25 6 M8 16 H 25 M8 16 C 15 16, 15 26, 25 26"
      stroke="currentColor"
      strokeOpacity="0.35"
      strokeWidth="2.25"
      strokeLinecap="round"
    />
    <path d="M8 16 C 15 16, 15 6, 25 6" stroke="hsl(var(--signal))" strokeWidth="2.25" strokeLinecap="round" />
    <circle cx="6" cy="16" r="3.5" fill="currentColor" />
    <circle cx="26" cy="6" r="3" fill="hsl(var(--signal))" />
    <circle cx="26" cy="16" r="2.25" fill="currentColor" fillOpacity="0.45" />
    <circle cx="26" cy="26" r="2.25" fill="currentColor" fillOpacity="0.45" />
  </svg>
);

export const Wordmark = ({ className }: { className?: string }) => (
  <span className={cn("flex items-center gap-2.5", className)}>
    <LogoMark className="h-7 w-7" />
    <span className="font-display text-xl font-bold tracking-tight">SmartAI</span>
  </span>
);
