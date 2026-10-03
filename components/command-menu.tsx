"use client";

import { useAuth } from "@clerk/nextjs";
import { BarChart3, CornerDownLeft, LayoutDashboard, Search, Settings, Sparkles, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { create } from "zustand";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

const useCommandMenu = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

interface CommandItem {
  label: string;
  hint: string;
  icon: LucideIcon;
  href: string;
  color?: string;
}

const PAGES: CommandItem[] = [
  { label: "Dashboard", hint: "Home", icon: LayoutDashboard, href: "/dashboard", color: "text-sky-500" },
  ...TOOLS.map((t) => ({ label: t.label, hint: t.description, icon: t.icon, href: t.href, color: t.color })),
  { label: "Usage", hint: "Your calls, tokens, and latency", icon: BarChart3, href: "/usage", color: "text-sky-400" },
  { label: "Settings", hint: "Plan and billing", icon: Settings, href: "/settings" },
];

// Small button in the top bar that opens the menu and shows the shortcut.
export const CommandHint = () => {
  const setOpen = useCommandMenu((s) => s.setOpen);
  const [isMac, setIsMac] = useState(true);

  useEffect(() => setIsMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="hidden sm:flex items-center gap-2 h-9 rounded-lg border bg-card px-3 text-sm text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Search className="h-4 w-4" />
      <span>Search or ask</span>
      <kbd className="ml-2 rounded border bg-muted px-1.5 text-[11px] font-sans">{isMac ? "⌘K" : "Ctrl K"}</kbd>
    </button>
  );
};

export const CommandMenu = () => {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { open, setOpen } = useCommandMenu();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!useCommandMenu.getState().open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = q
      ? PAGES.filter((p) => p.label.toLowerCase().includes(q) || p.hint.toLowerCase().includes(q))
      : PAGES;
    if (!q) return matches;
    const ask: CommandItem = {
      label: `Ask the Smart Assistant: "${query.trim()}"`,
      hint: "Routes your request to the right tool",
      icon: Sparkles,
      href: `/assistant?prompt=${encodeURIComponent(query.trim())}`,
      color: "text-signal",
    };
    return [...matches, ask];
  }, [query]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!isSignedIn) return null;

  const go = (item: CommandItem) => {
    setOpen(false);
    router.push(item.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && items[active]) {
      e.preventDefault();
      go(items[active]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="p-0 gap-0 overflow-hidden max-w-xl top-[20%] translate-y-0">
        <DialogTitle className="sr-only">Search pages or ask the assistant</DialogTitle>
        <div className="flex items-center gap-2 border-b px-4">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Go to a page, or type a question…"
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-list"
            aria-activedescendant={`command-${active}`}
          />
        </div>
        <ul id="command-list" ref={listRef} role="listbox" className="max-h-80 overflow-y-auto p-2">
          {items.map((item, index) => (
            <li
              key={item.href}
              id={`command-${index}`}
              data-index={index}
              role="option"
              aria-selected={index === active}
              onMouseEnter={() => setActive(index)}
              onClick={() => go(item)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 cursor-pointer",
                index === active && "bg-accent"
              )}
            >
              <item.icon className={cn("h-4 w-4 shrink-0", item.color)} />
              <div className="min-w-0 flex-1">
                <div className="text-sm truncate">{item.label}</div>
                <div className="text-xs text-muted-foreground truncate">{item.hint}</div>
              </div>
              {index === active && <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground" />}
            </li>
          ))}
          {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">No matches.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  );
};
