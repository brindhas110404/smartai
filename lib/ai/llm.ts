import OpenAI from "openai";
import type {
  ChatCompletionChunk,
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionCreateParamsStreaming,
} from "openai/resources/chat/completions";
import type { Stream } from "openai/streaming";

import { createWithFallback, gemini } from "./gemini";
import { MODELS } from "./models";

// Text and vision calls go through the LLM gateway (github.com/brindhas110404/llm-gateway)
// when LLM_GATEWAY_URL and LLM_GATEWAY_KEY are set. The gateway picks the provider
// (Gemini Flash-Lite, then Gemini Flash, then Groq), rate-limits, and records usage.
// Without those variables, SmartAI calls Gemini directly as before.
const GATEWAY_URL = process.env.LLM_GATEWAY_URL?.replace(/\/+$/, "");

// How long to wait for the gateway before calling Gemini directly.
// A stream only has to start: the first words normally arrive in 1-3 s, so 8 s means
// something is wrong. A full answer must be complete, and Gemini can take several seconds.
const STREAM_START_TIMEOUT_MS = 8_000;
const FULL_ANSWER_TIMEOUT_MS = 15_000;
// The Smart Assistant's plan is short and Groq answers in under 1 s, so 5 s is plenty.
export const PLAN_TIMEOUT_MS = 5_000;

// After the gateway times out or cannot be reached, it is probably asleep. Skip it for a
// minute so the next step of the same request does not wait for it again. The request that
// timed out has already started waking it, so traffic goes back to it after the pause.
const SKIP_AFTER_TIMEOUT_MS = 60_000;
let gatewaySkipUntil = 0;

function gatewayAvailable(): boolean {
  return gateway !== null && Date.now() >= gatewaySkipUntil;
}
const GATEWAY_KEY = process.env.LLM_GATEWAY_KEY;

export const gateway =
  GATEWAY_URL && GATEWAY_KEY
    ? new OpenAI({
        baseURL: `${GATEWAY_URL}/v1`,
        apiKey: GATEWAY_KEY,
        // The free gateway host can sleep when idle and take ~50 s to wake. Rather than keep
        // a user waiting that long, give up early and call Gemini directly (see the limits below).
        timeout: FULL_ANSWER_TIMEOUT_MS,
        maxRetries: 0,
      })
    : null;

// Gateway routes, defined in the gateway's providers.yaml.
export type Route = "default" | "fast" | "vision";

type Params = Omit<ChatCompletionCreateParamsNonStreaming, "model" | "stream">;
type StreamParams = Omit<ChatCompletionCreateParamsStreaming, "model" | "stream">;

// When the gateway cannot answer at all (asleep past the timeout, down, misconfigured),
// SmartAI still works by calling Gemini itself. A bad request (400/413/422) would fail
// there too, and a 429 means SmartAI hit its own rate limit, so those are not retried.
function shouldBypassGateway(error: any): boolean {
  const status: number | undefined = error?.status;
  if (status === undefined) return true; // timeout or connection error
  return status >= 500 || status === 401 || status === 403 || status === 404;
}

function logBypass(error: any) {
  if (error?.status === undefined) gatewaySkipUntil = Date.now() + SKIP_AFTER_TIMEOUT_MS;
  console.log(`[GATEWAY_BYPASS] ${error?.status ?? error?.name ?? "error"}; calling Gemini directly`);
}

// Non-streaming completion. `model` in the result names what answered, for usage logs:
// "gateway/<provider>" through the gateway, or the Gemini model name when direct.
export async function complete(
  route: Route,
  params: Params,
  directModel: string = MODELS.text,
  timeoutMs: number = FULL_ANSWER_TIMEOUT_MS,
  // The gateway caches exact repeats on some routes (the fast route, for an hour). Callers whose
  // answers should stay fresh, like the agent, pass false to send "Cache-Control: no-cache".
  useCache: boolean = true
) {
  if (gateway && gatewayAvailable()) {
    try {
      const { data, response } = await gateway.chat.completions
        .create(
          { ...params, model: route, stream: false },
          { timeout: timeoutMs, ...(useCache ? {} : { headers: { "Cache-Control": "no-cache" } }) }
        )
        .withResponse();
      return { response: data, model: `gateway/${response.headers.get("x-gateway-provider") ?? "unknown"}` };
    } catch (error: any) {
      if (!shouldBypassGateway(error)) throw error;
      logBypass(error);
    }
  }
  return createWithFallback({ ...params, model: directModel, stream: false }, MODELS.fallback);
}

// Streaming completion. The gateway only answers once a provider has started replying,
// so a failure here happens before any text has reached the user.
export async function stream(
  route: Route,
  params: StreamParams,
  directModel: string = MODELS.text
): Promise<{ stream: Stream<ChatCompletionChunk>; model: string }> {
  if (gateway && gatewayAvailable()) {
    try {
      const { data, response } = await gateway.chat.completions
        .create({ ...params, model: route, stream: true }, { timeout: STREAM_START_TIMEOUT_MS })
        .withResponse();
      return { stream: data, model: `gateway/${response.headers.get("x-gateway-provider") ?? "unknown"}` };
    } catch (error: any) {
      if (!shouldBypassGateway(error)) throw error;
      logBypass(error);
    }
  }
  const direct = { ...params, model: directModel, stream: true as const };
  try {
    return { stream: await gemini.chat.completions.create(direct), model: directModel };
  } catch (error: any) {
    if (error?.status === 503 || error?.status === 429) {
      console.log(`[GEMINI_FALLBACK] ${directModel} returned ${error.status}; retrying with ${MODELS.fallback}`);
      return { stream: await gemini.chat.completions.create({ ...direct, model: MODELS.fallback }), model: MODELS.fallback };
    }
    throw error;
  }
}
