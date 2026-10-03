import prismadb from "@/lib/prismadb";

export type ToolName =
  | "conversation"
  | "code"
  | "image"
  | "voice"
  | "vision"
  | "assistant-router";

interface UsageEntry {
  userId: string;
  tool: ToolName;
  model: string;
  latencyMs: number;
  promptTokens?: number;
  completionTokens?: number;
  success: boolean;
  routedBy?: string;
}

// Logging must never break a user request, so failures are only reported to the console.
export async function logUsage(entry: UsageEntry) {
  try {
    await prismadb.usageLog.create({ data: entry });
  } catch (error) {
    console.log("[USAGE_LOG_ERROR]", error);
  }
}

// Runs an AI call, measures how long it took, and records the result either way.
export async function trackUsage<T>(
  meta: { userId: string; tool: ToolName; model: string; routedBy?: string },
  fn: () => Promise<T>,
  getTokens?: (result: T) => { promptTokens?: number; completionTokens?: number }
): Promise<T> {
  const started = Date.now();
  try {
    const result = await fn();
    await logUsage({
      ...meta,
      latencyMs: Date.now() - started,
      success: true,
      ...(getTokens ? getTokens(result) : {}),
    });
    return result;
  } catch (error) {
    await logUsage({ ...meta, latencyMs: Date.now() - started, success: false });
    throw error;
  }
}
