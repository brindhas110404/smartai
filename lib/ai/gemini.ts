import OpenAI from "openai";

// Gemini exposes an OpenAI-compatible endpoint, so the OpenAI SDK works unchanged.
export const gemini = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY ?? "missing",
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

// Gemini answers 503 when a model is overloaded and 429 when the free tier is rate-limited.
// In either case, retry once on the lighter fallback model so the user still gets an answer.
type CreateParams = Parameters<typeof gemini.chat.completions.create>[0] & { stream?: false };

export async function createWithFallback(params: CreateParams, fallbackModel: string) {
  try {
    const response = await gemini.chat.completions.create(params);
    return { response, model: params.model };
  } catch (error: any) {
    if ((error?.status === 503 || error?.status === 429) && params.model !== fallbackModel) {
      console.log(`[GEMINI_FALLBACK] ${params.model} returned ${error.status}; retrying with ${fallbackModel}`);
      const response = await gemini.chat.completions.create({ ...params, model: fallbackModel });
      return { response, model: fallbackModel };
    }
    throw error;
  }
}
