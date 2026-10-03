// Central place for every model SmartAI calls, so swapping a provider is a one-line change.
export const MODELS = {
  text: "gemini-3.5-flash", // chat + code (Gemini free tier)
  router: "gemini-3.5-flash-lite", // fast, cheap classifier for the Assistant
  vision: "gemini-3.5-flash", // image understanding
  image: "@cf/black-forest-labs/flux-1-schnell", // Cloudflare Workers AI
  speech: "@cf/myshell-ai/melotts", // Cloudflare Workers AI text-to-speech
} as const;
