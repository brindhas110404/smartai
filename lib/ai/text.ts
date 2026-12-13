import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

import { createWithFallback, gemini } from "./gemini";
import { MODELS } from "./models";

export type TextMode = "chat" | "code";

const SYSTEM_PROMPTS: Record<TextMode, string> = {
  chat: "You are SmartAI, a helpful assistant. Answer clearly and concisely. Use markdown when it helps readability.",
  code: "You are a code generator. Answer only in markdown code snippets. Use code comments for explanations.",
};

export interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

export async function runText(mode: TextMode, messages: IncomingMessage[]) {
  const { response, model } = await createWithFallback(
    {
      model: MODELS.text,
      messages: [
        { role: "system", content: SYSTEM_PROMPTS[mode] },
        ...(messages as ChatCompletionMessageParam[]),
      ],
    },
    MODELS.fallback
  );

  return {
    message: {
      role: "assistant" as const,
      content: response.choices[0]?.message?.content ?? "",
    },
    model,
    usage: {
      promptTokens: response.usage?.prompt_tokens,
      completionTokens: response.usage?.completion_tokens,
    },
  };
}

// Keep only well-formed messages and cap history so requests stay small.
export function sanitizeMessages(raw: unknown, maxMessages = 20): IncomingMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (m): m is IncomingMessage =>
        !!m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-maxMessages)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
}

// Streams the answer token by token so the reply appears immediately.
// Falls back to the backup model if the main one is busy (503) or rate-limited (429).
export async function streamText(mode: TextMode, messages: IncomingMessage[]) {
  const params = {
    model: MODELS.text,
    messages: [
      { role: "system" as const, content: SYSTEM_PROMPTS[mode] },
      ...(messages as ChatCompletionMessageParam[]),
    ],
    stream: true as const,
  };
  try {
    return { stream: await gemini.chat.completions.create(params), model: MODELS.text };
  } catch (error: any) {
    if (error?.status === 503 || error?.status === 429) {
      console.log(`[GEMINI_FALLBACK] ${MODELS.text} returned ${error.status}; retrying with ${MODELS.fallback}`);
      return {
        stream: await gemini.chat.completions.create({ ...params, model: MODELS.fallback }),
        model: MODELS.fallback,
      };
    }
    throw error;
  }
}
