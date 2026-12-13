import { NextResponse } from "next/server";

import { streamChat } from "@/lib/stream-chat";

export async function POST(req: Request) {
  try {
    return await streamChat(req, "code");
  } catch (error) {
    console.log("[CODE_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
