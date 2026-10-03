import { NextResponse } from "next/server";

import { MODELS } from "@/lib/ai/models";
import { SPEECH_LANGUAGES, SpeechLanguage, synthesizeSpeech } from "@/lib/ai/speech";
import { requireCredit, spendCredit } from "@/lib/guard";
import { trackUsage } from "@/lib/usage";

export const maxDuration = 60;

const MAX_CHARS = 1000;

export async function POST(req: Request) {
  try {
    const guard = await requireCredit();
    if (!guard.ok) return guard.response;

    const { text, lang = "en" } = await req.json();

    if (typeof text !== "string" || !text.trim()) {
      return new NextResponse("Text is required", { status: 400 });
    }
    if (text.length > MAX_CHARS) {
      return new NextResponse(`Text must be ${MAX_CHARS} characters or fewer`, { status: 400 });
    }
    const language: SpeechLanguage = SPEECH_LANGUAGES.includes(lang) ? lang : "en";

    const audio = await trackUsage(
      { userId: guard.userId, tool: "voice", model: MODELS.speech },
      () => synthesizeSpeech(text.trim(), language)
    );

    await spendCredit(guard.isPro);
    return NextResponse.json({ audio });
  } catch (error) {
    console.log("[VOICE_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
