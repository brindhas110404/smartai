import type { AssistantTool } from "@/lib/assistant-types";

import { complete, PLAN_TIMEOUT_MS } from "./llm";
import { MODELS } from "./models";

export const ROUTABLE_TOOLS: AssistantTool[] = ["conversation", "code", "image", "voice"];
export const MAX_STEPS = 3;
export const PREVIOUS = "{previous}";

export interface PlannedStep {
  tool: AssistantTool;
  input: string;
}

export interface RoutePlan {
  steps: PlannedStep[];
  reason: string;
  fallback: boolean;
}

const ROUTER_PROMPT = `You plan how an AI app answers a request. Available tools:
- "conversation": questions, explanations, writing, advice, general chat
- "code": writing, fixing, or explaining source code
- "image": generate a picture, drawing, illustration, or photo
- "voice": read text aloud as speech audio

Most requests need exactly one step. Use 2 or 3 steps only when the user clearly asks for a chain,
for example "write a haiku and read it aloud" or "invent a logo idea and draw it".
In a later step, write {previous} where the previous step's text output should go.

Reply with JSON only, no markdown:
{"steps": [{"tool": "<tool>", "input": "<clean prompt for that tool>"}], "reason": "<under 15 words>"}

For "image", input is a visual description. For "voice", input is the exact text to speak.`;

// Asks a small, fast model for a plan of one to three tool calls. The gateway's "fast"
// route tries Groq first (about 0.6 s per plan, against 2-5 s for Gemini, measured with
// scripts/compare-planner.mjs), then Gemini Flash-Lite. If the gateway has not answered
// within 5 s (for example while its free host wakes up), the plan comes from Gemini directly.
export async function planRequest(prompt: string) {
  const { response, model } = await complete(
    "fast",
    {
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: ROUTER_PROMPT },
        { role: "user", content: prompt },
      ],
    },
    MODELS.router,
    PLAN_TIMEOUT_MS
  );

  return {
    plan: parsePlan(response.choices[0]?.message?.content, prompt),
    model,
    usage: {
      promptTokens: response.usage?.prompt_tokens,
      completionTokens: response.usage?.completion_tokens,
    },
  };
}

export function fallbackPlan(prompt: string): RoutePlan {
  return {
    steps: [{ tool: "conversation", input: prompt }],
    reason: "Could not plan this request, so it was answered as a conversation.",
    fallback: true,
  };
}

// Validates the model's JSON. Anything unusable falls back to a single conversation step.
export function parsePlan(raw: string | null | undefined, prompt: string): RoutePlan {
  if (!raw) return fallbackPlan(prompt);

  let parsed: any;
  try {
    parsed = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, "").trim());
  } catch {
    return fallbackPlan(prompt);
  }

  // Accept the older single-tool shape too: {"tool": "...", "input": "..."}.
  const rawSteps: unknown[] = Array.isArray(parsed?.steps) ? parsed.steps : parsed?.tool ? [parsed] : [];

  const steps: PlannedStep[] = rawSteps
    .filter((s: any) => s && ROUTABLE_TOOLS.includes(s.tool))
    .slice(0, MAX_STEPS)
    .map((s: any, index) => {
      let input = typeof s.input === "string" && s.input.trim() ? s.input.trim() : prompt;
      // The first step has nothing before it to reference.
      if (index === 0) input = input.split(PREVIOUS).join(prompt);
      return { tool: s.tool as AssistantTool, input: input.slice(0, 2000) };
    });

  if (steps.length === 0) return fallbackPlan(prompt);

  return {
    steps,
    reason: typeof parsed.reason === "string" ? parsed.reason.slice(0, 200) : "",
    fallback: false,
  };
}

// Fills {previous} with the last text output. Media outputs pass along their own input instead.
export function resolveInput(input: string, previousText: string | undefined) {
  if (!input.includes(PREVIOUS)) return input;
  return input.split(PREVIOUS).join(previousText ?? "");
}
