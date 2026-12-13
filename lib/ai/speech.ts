import { runCloudflareModel } from "./cloudflare";
import { MODELS } from "./models";

export const SPEECH_LANGUAGES = ["en", "es"] as const;
export type SpeechLanguage = (typeof SPEECH_LANGUAGES)[number];

// Converts text to spoken MP3 audio with Deepgram Aura (via Workers AI) and returns a data URL.
export async function synthesizeSpeech(text: string, lang: SpeechLanguage = "en"): Promise<string> {
  const model = lang === "es" ? MODELS.speechEs : MODELS.speech;
  const res = await runCloudflareModel(model, { text, encoding: "mp3" });

  // The REST API may answer with JSON (base64 audio) or with raw MP3 bytes.
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const data = await res.json();
    return `data:audio/mpeg;base64,${data.result.audio}`;
  }

  const bytes = Buffer.from(await res.arrayBuffer());
  return `data:audio/mpeg;base64,${bytes.toString("base64")}`;
}
