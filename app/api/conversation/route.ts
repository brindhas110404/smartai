import { NextResponse } from "next/server";

import { runText, sanitizeMessages } from "@/lib/ai/text";
import { MODELS } from "@/lib/ai/models";
import { requireCredit, spendCredit } from "@/lib/guard";
import { trackUsage } from "@/lib/usage";

export async function POST(req: Request) {
  try {
    const guard = await requireCredit();
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const messages = sanitizeMessages(body.messages);

    if (messages.length === 0) {
      return new NextResponse("Messages are required", { status: 400 });
    }

    const result = await trackUsage(
      { userId: guard.userId, tool: "conversation", model: MODELS.text },
      () => runText("chat", messages),
      (r) => r.usage
    );

    await spendCredit(guard.isPro);
    return NextResponse.json(result.message);
  } catch (error) {
    console.log("[CONVERSATION_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
