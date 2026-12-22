import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

import { complete, stream } from "./llm";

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
  const { response, model } = await complete("default", {
    messages: [
      { role: "system", content: SYSTEM_PROMPTS[mode] },
      ...(messages as ChatCompletionMessageParam[]),
    ],
  });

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

// Asks for token counts in the last chunk, so streamed answers show tokens on the Usage page.
// Gemini and Groq both send them (checked 2026-12-22) and the gateway passes them through.
// The installed openai package predates this option in its types, but sends it as given.
const STREAM_USAGE = { stream_options: { include_usage: true } };

// Streams the answer token by token so the reply appears immediately. Provider fallback
// (and, without the gateway, the retry on the backup Gemini model) happens in ./llm.
export async function streamText(mode: TextMode, messages: IncomingMessage[]) {
  return stream("default", {
    ...STREAM_USAGE,
    messages: [
      { role: "system" as const, content: SYSTEM_PROMPTS[mode] },
      ...(messages as ChatCompletionMessageParam[]),
    ],
  });
}
