import { NextResponse } from "next/server";

import { sanitizeMessages, streamText } from "@/lib/ai/text";
import { requireCredit, spendCredit } from "@/lib/guard";
import { logUsage } from "@/lib/usage";

// Shared handler for the Conversation and Code tools: checks credits, then streams
// the model's reply as plain text. Usage (with token counts) is logged and the credit spent after the reply ends.
export async function streamChat(req: Request, kind: "conversation" | "code") {
  const guard = await requireCredit();
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const messages = sanitizeMessages(body.messages);
  if (messages.length === 0) {
    return new NextResponse("Messages are required", { status: 400 });
  }

  const started = Date.now();
  const { stream, model } = await streamText(kind === "code" ? "code" : "chat", messages);
  const encoder = new TextEncoder();
  const { userId, isPro } = guard;

  const textStream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let ok = false;
      let usage: { prompt_tokens?: number; completion_tokens?: number } | null | undefined;
      try {
        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content;
          if (text) controller.enqueue(encoder.encode(text));
          // Token counts arrive in the last chunk (Gemini also sends running totals; the last one wins).
          const chunkUsage = (chunk as { usage?: typeof usage }).usage;
          if (chunkUsage) usage = chunkUsage;
        }
        ok = true;
      } catch (error) {
        console.log(`[${kind.toUpperCase()}_STREAM_ERROR]`, error);
      }
      await logUsage({
        userId,
        tool: kind,
        model,
        latencyMs: Date.now() - started,
        success: ok,
        promptTokens: usage?.prompt_tokens,
        completionTokens: usage?.completion_tokens,
      });
      if (ok) {
        await spendCredit(isPro, userId);
        controller.close();
      } else {
        controller.error(new Error("Stream failed"));
      }
    },
  });

  return new Response(textStream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache, no-transform" },
  });
}
