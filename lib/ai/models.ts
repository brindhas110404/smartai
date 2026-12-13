// Central place for every model SmartAI calls, so swapping a provider is a one-line change.
export const MODELS = {
  text: "gemini-3.5-flash-lite", // chat + code: fast, low-latency model (Gemini free tier)
  router: "gemini-3.5-flash-lite", // fast, cheap classifier for the Assistant
  vision: "gemini-3.5-flash-lite", // image understanding
  fallback: "gemini-3.6-flash", // used when the main model is busy (503) or rate-limited (429)
  image: "@cf/black-forest-labs/flux-1-schnell", // Cloudflare Workers AI
  speech: "@cf/deepgram/aura-2-en", // Cloudflare Workers AI text-to-speech (English)
  speechEs: "@cf/deepgram/aura-2-es", // Spanish voice (MeloTTS was retired on Cloudflare in Nov 2026)
} as const;
