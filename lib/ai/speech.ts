import { runCloudflareModel } from "./cloudflare";
import { MODELS } from "./models";

export const SPEECH_LANGUAGES = ["en", "es"] as const;
export type SpeechLanguage = (typeof SPEECH_LANGUAGES)[number];

// Deepgram Aura answers a short sentence in about 3 seconds, but a 450-character paragraph
// ran past the 20-second limit and failed. So long text is read in pieces of up to
// CHUNK_CHARS characters, all requested at once, and the MP3 pieces are joined in order.
const CHUNK_CHARS = 180;
const CHUNK_TIMEOUT_MS = 25_000;

// Splits text into pieces of at most `max` characters, breaking between sentences where
// possible, then at commas, then at spaces, so no word is cut in half.
export function splitForSpeech(text: string, max = CHUNK_CHARS): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean ? [clean] : [];

  const pieces: string[] = [];
  const push = (part: string) => {
    if (part.length <= max) return pieces.push(part);
    // A sentence longer than `max`: break at the last comma, else the last space, before `max`.
    let rest = part;
    while (rest.length > max) {
      const window = rest.slice(0, max + 1);
      let cut = window.lastIndexOf(", ");
      cut = cut > max / 3 ? cut + 1 : window.lastIndexOf(" ");
      if (cut <= 0) cut = max;
      pieces.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) pieces.push(rest);
  };

  let current = "";
  for (const sentence of clean.split(/(?<=[.!?])\s+/)) {
    if (!current) current = sentence;
    else if (current.length + 1 + sentence.length <= max) current += " " + sentence;
    else {
      push(current);
      current = sentence;
    }
  }
  if (current) push(current);
  return pieces;
}

// Turns one piece of text into MP3 bytes.
async function speakPiece(model: string, text: string): Promise<Buffer> {
  const res = await runCloudflareModel(model, { text, encoding: "mp3" }, CHUNK_TIMEOUT_MS);
  // The REST API may answer with JSON (base64 audio) or with raw MP3 bytes.
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const data = await res.json();
    return Buffer.from(data.result.audio, "base64");
  }
  return Buffer.from(await res.arrayBuffer());
}

// Converts text to spoken MP3 audio with Deepgram Aura (via Workers AI) and returns a data URL.
export async function synthesizeSpeech(text: string, lang: SpeechLanguage = "en"): Promise<string> {
  const model = lang === "es" ? MODELS.speechEs : MODELS.speech;
  const pieces = splitForSpeech(text);
  if (pieces.length === 0) throw new Error("Nothing to read aloud");

  const audio = await Promise.all(pieces.map((piece) => speakPiece(model, piece)));
  return `data:audio/mpeg;base64,${Buffer.concat(audio).toString("base64")}`;
}
