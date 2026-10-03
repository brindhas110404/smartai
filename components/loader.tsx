import { LogoMark } from "@/components/logo";

export const Loader = ({ label = "Working on it…" }: { label?: string }) => (
  <div className="h-full flex flex-col gap-y-3 items-center justify-center" role="status" aria-live="polite">
    <LogoMark className="h-10 w-10 animate-pulse text-foreground" />
    <p className="text-sm text-muted-foreground">{label}</p>
  </div>
);
