"use client";

import axios from "axios";
import { ArrowUpRight, RotateCcw, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { requestErrorMessage } from "@/lib/request-error";

import { Heading } from "@/components/heading";
import { Loader } from "@/components/loader";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { useProModal } from "@/hooks/use-pro-modal";
import { usePromptFromUrl } from "@/hooks/use-prompt-from-url";
import { useToolStore } from "@/hooks/use-tool-store";
import type { AssistantResult, AssistantStep, AssistantTool } from "@/lib/assistant-types";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

const TOOL_HREF: Record<AssistantTool, string> = {
  conversation: "/conversation",
  code: "/code",
  image: "/image",
  voice: "/voice",
};
const toolInfo = (tool: AssistantTool) => TOOLS.find((t) => t.href === TOOL_HREF[tool])!;

const EXAMPLES = [
  "Explain how HTTPS works in simple terms",
  "Write a Python function that removes duplicates from a list",
  "A watercolor painting of a lighthouse at sunrise",
  "Write a short poem about autumn and read it aloud",
  "Invent a logo idea for a coffee shop and draw it",
];

// The route the request took, drawn as connected stops.
const RouteLine = ({ steps }: { steps: AssistantStep[] }) => (
  <ol className="flex flex-wrap items-center gap-y-2" aria-label="Route taken">
    <li className="flex items-center text-xs text-muted-foreground">
      <span className="h-2 w-2 rounded-full bg-foreground/60" aria-hidden="true" />
      <span className="ml-2">Your prompt</span>
    </li>
    {steps.map((step, index) => {
      const tool = toolInfo(step.tool);
      return (
        <li key={index} className="flex items-center">
          <span className="mx-2 h-px w-6 bg-signal" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-signal/50 bg-signal/10 px-2.5 py-1 text-xs font-medium">
            <tool.icon className={cn("h-3.5 w-3.5", tool.color)} aria-hidden="true" />
            {tool.label}
          </span>
        </li>
      );
    })}
  </ol>
);

const StepOutput = ({ step, index, total }: { step: AssistantStep; index: number; total: number }) => {
  const tool = toolInfo(step.tool);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {total > 1 ? `Step ${index + 1}: ` : ""}
          {tool.label}
        </span>
        <Link
          href={`${tool.href}?prompt=${encodeURIComponent(step.input)}`}
          className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
        >
          Open in {tool.label}
          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>
      {step.type === "text" && (
        <div className="rounded-xl border bg-card px-4 py-3">
          <Markdown>{step.content}</Markdown>
        </div>
      )}
      {step.type === "image" && (
        <div className="relative w-full max-w-sm aspect-square rounded-xl overflow-hidden border">
          <Image src={step.content} alt={step.input} fill className="object-cover" />
        </div>
      )}
      {step.type === "audio" && (
        <div className="space-y-2">
          <audio controls className="w-full max-w-md" src={step.content} />
          <div className="rounded-xl border bg-card px-4 py-3">
            <Markdown>{step.input}</Markdown>
          </div>
        </div>
      )}
    </div>
  );
};

const AssistantPage = () => {
  const router = useRouter();
  const proModal = useProModal();
  const results = useToolStore((s) => s.assistant);
  const setResults = useToolStore((s) => s.setAssistant);
  const clear = useToolStore((s) => s.clear);
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  usePromptFromUrl(setPrompt);

  const submit = async (text: string) => {
    if (!text.trim() || isLoading) return;
    try {
      setIsLoading(true);
      setPrompt(text);
      const response = await axios.post("/api/assistant", { prompt: text });
      const result: AssistantResult = { prompt: text, ...response.data };
      setResults((current) => [result, ...current]);
      setPrompt("");
    } catch (error: any) {
      if (error?.response?.status === 403) {
        proModal.onOpen();
      } else {
        toast.error(requestErrorMessage(error, "The assistant couldn't finish that request. Try again in a moment."));
      }
    } finally {
      setIsLoading(false);
      router.refresh();
    }
  };

  return (
    <div>
      <Heading
        title="Smart Assistant"
        description="Ask once. An agent picks the tools, checks each result, and chains them until the job is done."
        icon={Sparkles}
        iconColor="text-signal"
        bgColor="bg-signal/10"
      />
      <div className="px-4 lg:px-8 max-w-4xl space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(prompt);
          }}
          className="rounded-xl border bg-card p-2 pl-4 flex flex-col sm:flex-row gap-2 focus-within:ring-2 focus-within:ring-ring/40"
        >
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isLoading}
            placeholder="Ask a question, request code, describe an image, or chain them"
            aria-label="Your request"
            className="flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
          />
          <Button type="submit" variant="premium" disabled={isLoading || !prompt.trim()}>
            Send
          </Button>
        </form>

        {results.length === 0 ? (
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                disabled={isLoading}
                onClick={() => submit(example)}
                className="text-xs border rounded-full px-3 py-1.5 hover:bg-accent transition-colors disabled:opacity-50"
              >
                {example}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => clear("assistant")} disabled={isLoading}>
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Clear history
            </Button>
          </div>
        )}

        {isLoading && (
          <div className="py-10">
            <Loader label="Planning and running your request…" />
          </div>
        )}
        {results.length === 0 && !isLoading && (
          <Empty
            label="Try a chained request like “write a poem and read it aloud”. You'll see each step the assistant takes."
            icon={Sparkles}
          />
        )}

        <div className="space-y-6">
          {results.map((result, index) => (
            <article key={index} className="rounded-2xl border bg-background p-5 space-y-4">
              <p className="font-medium">{result.prompt}</p>
              <div className="space-y-1.5">
                <RouteLine steps={result.steps} />
                {result.reason && <p className="text-xs text-muted-foreground">{result.reason}</p>}
              </div>
              <div className="space-y-5">
                {result.steps.map((step, i) => (
                  <StepOutput key={i} step={step} index={i} total={result.steps.length} />
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AssistantPage;
