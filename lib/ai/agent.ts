import type {
  ChatCompletionMessageParam,
  ChatCompletionMessageToolCall,
  ChatCompletionTool,
} from "openai/resources/chat/completions";

import type { AssistantStep, AssistantTool } from "@/lib/assistant-types";

import { complete, type Route } from "./llm";
import { MODELS } from "./models";

// Smart Assistant agent: instead of planning every step up front, the model works in a loop.
// It answers directly or calls a tool, sees the tool's result, and decides what to do next,
// until it gives a final answer. Tool calls are capped, and a failed tool is reported back to
// the model so it can tell the user (or try something else) instead of crashing the request.

export const MAX_TOOL_CALLS = 3;
export const MAX_TURNS = MAX_TOOL_CALLS + 1; // the last turn must be a plain answer
const TURN_TIMEOUT_MS = 8_000;

export const AGENT_TOOLS: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "write_code",
      description: "Write, fix, or explain source code. Use only when the user asks for code.",
      parameters: {
        type: "object",
        properties: { request: { type: "string", description: "What the code should do, in full." } },
        required: ["request"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "generate_image",
      description: "Create a picture, drawing, logo, or photo. Use only when the user asks for an image.",
      parameters: {
        type: "object",
        properties: { description: { type: "string", description: "A detailed visual description." } },
        required: ["description"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "read_aloud",
      description: "Turn text into spoken audio. Use only when the user asks to hear something.",
      parameters: {
        type: "object",
        properties: { text: { type: "string", description: "The exact words to speak." } },
        required: ["text"],
      },
    },
  },
];

const TOOL_TO_STEP: Record<string, AssistantTool> = {
  write_code: "code",
  generate_image: "image",
  read_aloud: "voice",
};

export const AGENT_PROMPT = `You are SmartAI's assistant. Answer the user directly, or use tools when they ask for something you cannot write in text:
- write_code for code: whenever the user asks for code, use write_code instead of writing the code yourself
- generate_image for pictures
- read_aloud to speak text out loud
Call each tool once for each thing the user asked for: after a tool succeeds, do not call it again for the same request. Use at most ${MAX_TOOL_CALLS} tool calls. For a chain such as "write a haiku and read it aloud", write the text yourself and pass it to the next tool.
When you are done, reply to the user. If you wrote text they asked for (a poem, an answer), include it. If a tool made code, an image, or audio, the user already sees it: say one short line about it and do not repeat it. If a tool failed, say so plainly.`;

// Runs one tool and returns the step to show the user. Supplied by the caller (the API route
// tracks usage for each call), so the loop itself can be tested with fake tools.
export type RunTool = (tool: AssistantTool, input: string) => Promise<AssistantStep>;

export interface AgentResult {
  steps: AssistantStep[];
  trace: string[]; // what happened, in order, for the "reason" line and for debugging
  turns: number;
  models: string[];
}

type Usage = { promptTokens?: number; completionTokens?: number; model: string; latencyMs: number };

function toolInput(name: string, rawArgs: string): string | null {
  try {
    const args = JSON.parse(rawArgs || "{}");
    const value = name === "write_code" ? args.request : name === "generate_image" ? args.description : args.text;
    return typeof value === "string" && value.trim() ? value.trim().slice(0, 2000) : null;
  } catch {
    return null;
  }
}

// The conversation so far, with tool calls and results written out as text, so any model can
// continue it no matter which provider made the earlier calls.
export function asPlainText(messages: ChatCompletionMessageParam[]): ChatCompletionMessageParam[] {
  const [system, user, ...rest] = messages;
  if (rest.length === 0) return messages;
  const lines: string[] = [];
  for (const m of rest) {
    if (m.role === "assistant" && "tool_calls" in m && m.tool_calls) {
      for (const c of m.tool_calls) lines.push(`You called ${c.function.name}(${c.function.arguments.slice(0, 500)}).`);
    } else if (m.role === "tool") {
      lines.push(`Result: ${String(m.content).slice(0, 1500)}`);
    }
  }
  return [
    system,
    user,
    { role: "assistant", content: `Steps so far:\n${lines.join("\n")}` },
    { role: "user", content: "Continue: call the next tool only if something I asked for is still missing; otherwise give the final answer." },
  ];
}

// What the model is told after a tool runs. Images and audio are data URLs of hundreds of
// kilobytes, so the model only hears that they were made.
function toolReport(step: AssistantStep): string {
  if (step.type === "image") return "ok: the image was created and is shown to the user.";
  if (step.type === "audio") return "ok: the audio was created and is playing for the user.";
  return `ok: the code is shown to the user. Do not call write_code again for this request. For reference:\n${step.content.slice(0, 3000)}`;
}

export async function runAgent(
  prompt: string,
  runTool: RunTool,
  onUsage: (usage: Usage) => Promise<void> | void = () => {},
  route: Route = "fast"
): Promise<AgentResult> {
  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: AGENT_PROMPT },
    { role: "user", content: prompt },
  ];
  const steps: AssistantStep[] = [];
  const trace: string[] = [];
  const models: string[] = [];
  let toolCalls = 0;

  for (let turn = 1; turn <= MAX_TURNS; turn++) {
    const mustAnswer = toolCalls >= MAX_TOOL_CALLS || turn === MAX_TURNS;
    const turnStarted = Date.now();
    const params = { messages, tools: AGENT_TOOLS, tool_choice: mustAnswer ? ("none" as const) : ("auto" as const) };
    let turnResult;
    try {
      turnResult = await complete(route, params, MODELS.router, TURN_TIMEOUT_MS, false); // fresh, never a cached replay
    } catch (error: any) {
      // A provider can reject its own malformed tool call with a 400. The gateway returns 400s
      // without trying another provider (normally the request itself is bad), so retry this
      // turn once on the default route, which starts with a different model.
      // The retry also rewrites earlier tool calls as plain text: a model that did not make a
      // call can reject it (Gemini 3 expects its own signature on every earlier tool call).
      if (error?.status !== 400 || route === "default") throw error;
      trace.push("retried a rejected turn");
      turnResult = await complete("default", { ...params, messages: asPlainText(messages) }, MODELS.router, TURN_TIMEOUT_MS, false);
    }
    const { response, model } = turnResult;
    models.push(model);
    await onUsage({
      promptTokens: response.usage?.prompt_tokens,
      completionTokens: response.usage?.completion_tokens,
      model,
      latencyMs: Date.now() - turnStarted,
    });

    const message = response.choices[0]?.message;
    const calls: ChatCompletionMessageToolCall[] = (message?.tool_calls ?? []).filter((c) => c.type === "function");

    if (calls.length === 0 || mustAnswer) {
      const text = message?.content?.trim() ?? "";
      if (text) steps.push({ tool: "conversation", input: prompt, type: "text", content: text });
      trace.push("answer");
      return { steps, trace, turns: turn, models };
    }

    messages.push({ role: "assistant", content: message?.content ?? null, tool_calls: calls });

    for (const call of calls) {
      const name = call.function.name;
      const tool = TOOL_TO_STEP[name];
      const input = tool ? toolInput(name, call.function.arguments) : null;
      let report: string;

      if (!tool || input === null) {
        report = `error: ${tool ? "missing input" : `unknown tool "${name}"`}.`;
        trace.push(`${name} (bad call)`);
      } else if (toolCalls >= MAX_TOOL_CALLS) {
        report = "skipped: the step limit was reached. Answer with what you have.";
        trace.push(`${name} (skipped)`);
      } else {
        toolCalls++;
        try {
          const step = await runTool(tool, input);
          steps.push(step);
          report = toolReport(step);
          trace.push(name);
        } catch (error: any) {
          report = `error: ${name} failed (${error?.message ?? "unknown error"}). Tell the user.`;
          trace.push(`${name} (failed)`);
        }
      }
      messages.push({ role: "tool", tool_call_id: call.id, content: report });
    }
  }

  // Not reached: the last turn always returns.
  return { steps, trace, turns: MAX_TURNS, models };
}

// One line for the page, e.g. "Agent: generate_image, read_aloud, then answered (3 model turns)".
export function describeTrace(result: AgentResult): string {
  const tools = result.trace.filter((t) => t !== "answer" && !t.startsWith("retried"));
  const turns = `${result.turns} model turn${result.turns === 1 ? "" : "s"}`;
  return tools.length ? `Agent: ${tools.join(", ")}, then answered (${turns})` : `Answered directly (${turns})`;
}
