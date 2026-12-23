import { NextResponse } from "next/server";

import { generateImage } from "@/lib/ai/image";
import { describeTrace, runAgent } from "@/lib/ai/agent";
import { MODELS } from "@/lib/ai/models";
import { synthesizeSpeech } from "@/lib/ai/speech";
import { runText } from "@/lib/ai/text";
import type { AssistantStep, AssistantTool } from "@/lib/assistant-types";
import { requireCredit, spendCredit } from "@/lib/guard";
import { logUsage, trackUsage } from "@/lib/usage";

export const maxDuration = 60;

// Runs one tool for the agent and returns its output.
async function runStep(userId: string, tool: AssistantTool, input: string): Promise<AssistantStep> {
  const meta = { userId, routedBy: "assistant" };

  switch (tool) {
    case "code":
    case "conversation": {
      const r = await trackUsage(
        { ...meta, tool, model: MODELS.text },
        () => runText(tool === "code" ? "code" : "chat", [{ role: "user", content: input }]),
        (res) => ({ ...res.usage, model: res.model })
      );
      return { tool, input, type: "text", content: r.message.content };
    }
    case "image": {
      const url = await trackUsage({ ...meta, tool, model: MODELS.image }, () => generateImage(input.slice(0, 1000)));
      return { tool, input, type: "image", content: url };
    }
    case "voice": {
      const audio = await trackUsage({ ...meta, tool, model: MODELS.speech }, () =>
        synthesizeSpeech(input.slice(0, 1000))
      );
      return { tool, input, type: "audio", content: audio };
    }
  }
}

// Smart Assistant: an agent loop (lib/ai/agent.ts). The model answers directly or calls tools,
// sees each result, and decides the next step, with at most 3 tool calls.
// One request costs one credit no matter how many steps it takes.
export async function POST(req: Request) {
  try {
    const guard = await requireCredit();
    if (!guard.ok) return guard.response;

    const { prompt } = await req.json();
    if (typeof prompt !== "string" || !prompt.trim()) {
      return new NextResponse("Prompt is required", { status: 400 });
    }
    const text = prompt.trim().slice(0, 4000);
    const userId = guard.userId;

    let steps: AssistantStep[] = [];
    let reason = "";
    let fallback = false;
    try {
      const result = await runAgent(
        text,
        (tool, input) => runStep(userId, tool, input),
        // Each model turn is logged like any other call, under the Assistant's own label.
        (usage) =>
          logUsage({
            userId,
            tool: "assistant-router",
            model: usage.model,
            latencyMs: usage.latencyMs,
            success: true,
            promptTokens: usage.promptTokens,
            completionTokens: usage.completionTokens,
          })
      );
      steps = result.steps;
      reason = describeTrace(result);
    } catch (error) {
      console.log("[ASSISTANT_AGENT_ERROR]", error);
    }

    // If the agent failed, or ended without anything to show, answer as a plain conversation.
    if (steps.length === 0) {
      steps = [await runStep(userId, "conversation", text)];
      reason = "Answered as a conversation (the agent could not finish).";
      fallback = true;
    }

    await spendCredit(guard.isPro);

    return NextResponse.json({ reason, fallback, steps });
  } catch (error) {
    console.log("[ASSISTANT_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
