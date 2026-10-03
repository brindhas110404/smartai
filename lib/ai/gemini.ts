import OpenAI from "openai";

// Gemini exposes an OpenAI-compatible endpoint, so the OpenAI SDK works unchanged.
export const gemini = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY ?? "missing",
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});
