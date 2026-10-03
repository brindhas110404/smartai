import { NextResponse } from "next/server";

import { generateImage } from "@/lib/ai/image";
import { MODELS } from "@/lib/ai/models";
import { requireCredit, spendCredit } from "@/lib/guard";
import { trackUsage } from "@/lib/usage";

export const maxDuration = 60;

const MAX_IMAGES = 4;

export async function POST(req: Request) {
  try {
    const guard = await requireCredit();
    if (!guard.ok) return guard.response;

    const { prompt, amount = 1 } = await req.json();

    if (typeof prompt !== "string" || !prompt.trim()) {
      return new NextResponse("Prompt is required", { status: 400 });
    }

    const count = Math.min(Math.max(parseInt(amount, 10) || 1, 1), MAX_IMAGES);

    const images = await trackUsage(
      { userId: guard.userId, tool: "image", model: MODELS.image },
      () => Promise.all(Array.from({ length: count }, () => generateImage(prompt.slice(0, 1000))))
    );

    await spendCredit(guard.isPro);
    return NextResponse.json(images.map((url) => ({ url })));
  } catch (error) {
    console.log("[IMAGE_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
