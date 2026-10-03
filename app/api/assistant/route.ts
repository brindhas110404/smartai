import { NextResponse } from "next/server";

import { generateImage } from "@/lib/ai/image";
import { MODELS } from "@/lib/ai/models";
import { fallbackPlan, planRequest, resolveInput, type RoutePlan } from "@/lib/ai/router";
import { synthesizeSpeech } from "@/lib/ai/speech";
import { runText } from "@/lib/ai/text";
import type { AssistantStep, AssistantTool } from "@/lib/assistant-types";
import { requireCredit, spendCredit } from "@/lib/guard";
import { trackUsage } from "@/lib/usage";

export const maxDuration = 60;

// Runs one planned step and returns its output.
async function runStep(userId: string, tool: AssistantTool, input: string): Promise<AssistantStep> {
  const meta = { userId, routedBy: "assistant" };

  switch (tool) {
    case "code":
    case "conversation": {
      const r = await trackUsage(
        { ...meta, tool, model: MODELS.text },
        () => runText(tool === "code" ? "code" : "chat", [{ role: "user", content: input }]),
        (res) => res.usage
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

// Smart Assistant: plan with a small model, then run up to three chained tools.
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

    let plan: RoutePlan;
    try {
      ({ plan } = await trackUsage(
        { userId, tool: "assistant-router", model: MODELS.router },
        () => planRequest(text),
        (r) => r.usage
      ));
    } catch (error) {
      console.log("[ASSISTANT_ROUTER_ERROR]", error);
      plan = fallbackPlan(text);
    }

    const steps: AssistantStep[] = [];
    let lastText: string | undefined;

    for (const planned of plan.steps) {
      // For media steps, the "text" passed forward is what they were asked to make.
      const input = resolveInput(planned.input, lastText ?? steps.at(-1)?.input) || text;
      const step = await runStep(userId, planned.tool, input);
      steps.push(step);
      lastText = step.type === "text" ? step.content : input;
    }

    await spendCredit(guard.isPro);

    return NextResponse.json({ reason: plan.reason, fallback: plan.fallback, steps });
  } catch (error) {
    console.log("[ASSISTANT_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
