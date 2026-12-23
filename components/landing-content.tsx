"use client";

import { useAuth } from "@clerk/nextjs";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    title: "Decide",
    body: "An agent model on Groq reads your prompt. It answers directly, or calls a tool: code, image, or voice.",
  },
  {
    title: "Check and chain",
    body: "It sees each tool's result before the next step, up to three tools, so “write a poem and read it aloud” just works.",
  },
  {
    title: "Record",
    body: "Every call is logged with its model, latency, and token count, and shows up on your Usage page.",
  },
];

export const LandingContent = () => {
  const { isSignedIn } = useAuth();

  return (
    <>
      <section id="tools" className="px-4 sm:px-6 py-20 border-t scroll-mt-4">
        <div className="max-w-2xl mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Six tools behind one prompt box</h2>
          <p className="mt-3 text-muted-foreground">
            Use the Smart Assistant and let it decide, or open any tool directly.
          </p>
        </div>
        <ul className="grid sm:grid-cols-2 border-t">
          {TOOLS.map((tool, index) => (
            <li key={tool.href} className={cn("border-b", index % 2 === 0 && "sm:border-r")}>
              <Link
                href={isSignedIn ? tool.href : "/sign-up"}
                className="group flex items-start gap-4 p-5 sm:p-6 hover:bg-accent/60 transition-colors focus-visible:outline-none focus-visible:bg-accent"
              >
                <div className={cn("p-2 rounded-lg shrink-0", tool.bgColor)}>
                  <tool.icon className={cn("w-5 h-5", tool.color)} aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold">{tool.label}</div>
                  <p className="text-sm text-muted-foreground mt-0.5">{tool.description}</p>
                </div>
                <ArrowUpRight
                  className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="how-it-works" className="px-4 sm:px-6 py-20 border-t scroll-mt-4">
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-2xl">What happens when you hit Send</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative pl-12">
              <span className="absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-signal font-display font-bold dark:bg-signal dark:text-ink">
                {index + 1}
              </span>
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
};

export default LandingContent;
