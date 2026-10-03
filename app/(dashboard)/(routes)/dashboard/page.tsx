"use client";

import { useUser } from "@clerk/nextjs";
import { ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

const DashboardPage = () => {
  const router = useRouter();
  const { user } = useUser();
  const [prompt, setPrompt] = useState("");
  const tools = TOOLS.filter((t) => t.href !== "/assistant");

  return (
    <div className="px-4 lg:px-8 max-w-5xl space-y-10">
      <section className="rounded-2xl bg-ink text-white dark:bg-card dark:border p-6 sm:p-8 space-y-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {user?.firstName ? `What should we make, ${user.firstName}?` : "What should we make?"}
          </h1>
          <p className="text-white/60 mt-1.5 text-sm">
            Type anything. The Smart Assistant picks the tool, or chains a few.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (prompt.trim()) router.push(`/assistant?prompt=${encodeURIComponent(prompt.trim())}`);
          }}
          className="flex flex-col sm:flex-row gap-2 rounded-xl bg-white/[0.06] border border-white/10 p-2 pl-4 focus-within:ring-2 focus-within:ring-signal/60"
        >
          <Sparkles className="hidden sm:block h-5 w-5 self-center text-signal shrink-0" aria-hidden="true" />
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Write a haiku about Mondays and read it aloud"
            aria-label="Ask the Smart Assistant"
            className="flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-white/40"
          />
          <Button type="submit" variant="premium" disabled={!prompt.trim()}>
            Ask the assistant
          </Button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Or open a tool</h2>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {tools.map((tool) => (
            <li key={tool.href}>
              <Link
                href={tool.href}
                className="group flex h-full items-start gap-3 rounded-xl border bg-card p-4 hover:border-foreground/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className={cn("p-2 rounded-lg shrink-0", tool.bgColor)}>
                  <tool.icon className={cn("w-5 h-5", tool.color)} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{tool.label}</div>
                  <p className="text-sm text-muted-foreground">{tool.description}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-sm text-muted-foreground">
        Press <kbd className="rounded border bg-muted px-1.5 text-xs">⌘K</kbd> or{" "}
        <kbd className="rounded border bg-muted px-1.5 text-xs">Ctrl K</kbd> anywhere to jump between tools. See your
        activity on the{" "}
        <Link href="/usage" className="underline underline-offset-4 hover:text-foreground">
          Usage
        </Link>{" "}
        page, or manage your plan in{" "}
        <Link href="/settings" className="underline underline-offset-4 hover:text-foreground">
          Settings
        </Link>
        .
      </p>
    </div>
  );
};

export default DashboardPage;
