import { NextResponse } from "next/server";

import { MODELS } from "@/lib/ai/models";
import { askAboutImage } from "@/lib/ai/vision";
import { requireCredit, spendCredit } from "@/lib/guard";
import { trackUsage } from "@/lib/usage";

export const maxDuration = 60;

// Vercel rejects request bodies over ~4.5 MB; the page shrinks images well below this.
const MAX_IMAGE_CHARS = 4_000_000;
const ALLOWED_PREFIX = /^data:image\/(png|jpeg|webp|gif);base64,/;

export async function POST(req: Request) {
  try {
    const guard = await requireCredit();
    if (!guard.ok) return guard.response;

    const { image, question } = await req.json();

    if (typeof image !== "string" || !ALLOWED_PREFIX.test(image)) {
      return new NextResponse("A PNG, JPEG, WebP, or GIF image is required", { status: 400 });
    }
    if (image.length > MAX_IMAGE_CHARS) {
      return new NextResponse("Image is too large", { status: 413 });
    }

    const prompt =
      typeof question === "string" && question.trim()
        ? question.trim().slice(0, 2000)
        : "Describe this image in detail.";

    const result = await trackUsage(
      { userId: guard.userId, tool: "vision", model: MODELS.vision },
      () => askAboutImage(image, prompt),
      (r) => ({ ...r.usage, model: r.model })
    );

    await spendCredit(guard.isPro);
    return NextResponse.json({ answer: result.answer });
  } catch (error) {
    console.log("[VISION_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
