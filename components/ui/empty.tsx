import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";

interface EmptyProps {
  label: string;
  icon?: LucideIcon;
}

export const Empty = ({ label, icon: Icon = Inbox }: EmptyProps) => (
  <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 px-6 text-center">
    <Icon className="h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
    <p className="text-sm text-muted-foreground max-w-sm">{label}</p>
  </div>
);
