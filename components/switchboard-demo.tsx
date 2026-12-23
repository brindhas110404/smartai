"use client";

import { Code, ImageIcon, MessageSquare, Mic, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

interface Port {
  label: string;
  icon: LucideIcon;
  color: string;
}

const PORTS: Port[] = [
  { label: "Conversation", icon: MessageSquare, color: "text-violet-500" },
  { label: "Code", icon: Code, color: "text-green-600" },
  { label: "Image", icon: ImageIcon, color: "text-pink-600" },
  { label: "Voice", icon: Mic, color: "text-emerald-500" },
];

const SCENARIOS: { prompt: string; route: number[] }[] = [
  { prompt: "Explain how HTTPS keeps my password safe", route: [0] },
  { prompt: "Write a React hook that debounces a value", route: [1] },
  { prompt: "A lighthouse at sunrise, in watercolor", route: [2] },
  { prompt: "Write a haiku about rain and read it aloud", route: [0, 3] },
];

// Geometry of the SVG board (viewBox units).
const W = 400;
const ROW = 64;
const TOP = 40;
const IN_X = 24;
const IN_Y = TOP + (ROW * (PORTS.length - 1)) / 2;
const PORT_X = 232;
const portY = (i: number) => TOP + i * ROW;
const H = TOP * 2 + ROW * (PORTS.length - 1);
const wire = (i: number) => `M ${IN_X} ${IN_Y} C ${IN_X + 120} ${IN_Y}, ${PORT_X - 110} ${portY(i)}, ${PORT_X} ${portY(i)}`;

type Phase = "typing" | "routing" | "done";

// Animated "switchboard": a prompt is typed, then the agent lights the tools it would call.
export const SwitchboardDemo = () => {
  const [scenario, setScenario] = useState(0);
  const [typed, setTyped] = useState(0);
  const [phase, setPhase] = useState<Phase>("typing");
  const [lit, setLit] = useState(0);
  const [reduced, setReduced] = useState(false);

  const { prompt, route } = SCENARIOS[scenario];

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (reduced) {
      setTyped(prompt.length);
      setLit(route.length);
      setPhase("done");
      const t = setTimeout(() => setScenario((s) => (s + 1) % SCENARIOS.length), 4000);
      return () => clearTimeout(t);
    }

    if (phase === "typing") {
      if (typed < prompt.length) {
        const t = setTimeout(() => setTyped((n) => n + 1), 32);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setPhase("routing"), 350);
      return () => clearTimeout(t);
    }

    if (phase === "routing") {
      if (lit < route.length) {
        const t = setTimeout(() => setLit((n) => n + 1), 650);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setPhase("done"), 200);
      return () => clearTimeout(t);
    }

    const t = setTimeout(() => {
      setScenario((s) => (s + 1) % SCENARIOS.length);
      setTyped(0);
      setLit(0);
      setPhase("typing");
    }, 2600);
    return () => clearTimeout(t);
  }, [phase, typed, lit, prompt.length, route.length, reduced]);

  const activePorts = route.slice(0, lit);

  return (
    <figure
      className="rounded-2xl border border-wire/40 bg-ink dark:bg-card dark:border-white/10 text-white shadow-[0_30px_80px_-30px_hsl(var(--ink)/0.6)] overflow-hidden"
      aria-label="Animated example of the SmartAI agent choosing tools for prompts"
    >
      <div className="border-b border-white/10 px-5 py-4">
        <p className="text-xs text-white/50 mb-1.5">Prompt</p>
        <p className="font-display text-lg leading-snug min-h-[3.5rem]" aria-live="polite">
          {prompt.slice(0, typed)}
          {phase === "typing" && <span className="inline-block w-[2px] h-5 align-[-3px] ml-0.5 bg-signal animate-pulse" />}
        </p>
      </div>

      <div className="relative px-2 py-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" aria-hidden="true">
          {PORTS.map((_, i) => {
            const on = activePorts.includes(i);
            return (
              <g key={i}>
                <path d={wire(i)} fill="none" stroke="white" strokeOpacity={0.14} strokeWidth={2} />
                <path
                  d={wire(i)}
                  fill="none"
                  stroke="hsl(var(--signal))"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={on ? 0 : 1}
                  strokeOpacity={on ? 1 : 0}
                  style={{ transition: reduced ? "none" : "stroke-dashoffset 600ms ease-out, stroke-opacity 150ms" }}
                />
              </g>
            );
          })}
          <circle cx={IN_X} cy={IN_Y} r={9} fill="white" />
          <circle
            cx={IN_X}
            cy={IN_Y}
            r={15}
            fill="none"
            stroke="hsl(var(--signal))"
            strokeOpacity={phase === "routing" ? 0.8 : 0}
            style={{ transition: "stroke-opacity 300ms" }}
          />
          {PORTS.map((_, i) => (
            <circle
              key={i}
              cx={PORT_X}
              cy={portY(i)}
              r={6}
              fill={activePorts.includes(i) ? "hsl(var(--signal))" : "white"}
              fillOpacity={activePorts.includes(i) ? 1 : 0.25}
              style={{ transition: "fill 300ms, fill-opacity 300ms" }}
            />
          ))}
        </svg>

        <ul className="absolute inset-y-2 right-3" style={{ left: `${((PORT_X + 18) / W) * 100}%` }}>
          {PORTS.map((port, i) => {
            const order = activePorts.indexOf(i);
            const on = order !== -1;
            return (
              <li
                key={port.label}
                style={{ top: `${(portY(i) / H) * 100}%` }}
                className={cn(
                  "absolute inset-x-0 -translate-y-1/2 flex items-center gap-1.5 sm:gap-2 rounded-lg px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-xs sm:text-sm transition-colors duration-300",
                  on ? "bg-white/10 text-white" : "text-white/40"
                )}
              >
                <port.icon className={cn("h-4 w-4", on ? port.color : "text-white/30")} />
                <span className="truncate">{port.label}</span>
                {on && route.length > 1 && (
                  <span className="ml-auto text-[11px] text-signal tabular-nums">{order + 1}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <figcaption className="border-t border-white/10 px-5 py-3 text-xs text-white/55 min-h-[2.75rem] flex items-center">
        {phase === "done" || reduced
          ? route.length > 1
            ? `Chained: ${route.map((r) => PORTS[r].label).join(", then ")}`
            : `Routed to ${PORTS[route[0]].label}`
          : phase === "routing"
          ? "Choosing tools…"
          : "Waiting for the prompt…"}
      </figcaption>
    </figure>
  );
};
