import { NextResponse } from "next/server";

import { streamChat } from "@/lib/stream-chat";

export async function POST(req: Request) {
  try {
    return await streamChat(req, "conversation");
  } catch (error) {
    console.log("[CONVERSATION_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
