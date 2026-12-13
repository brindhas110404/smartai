import { auth } from "@clerk/nextjs";
import { NextResponse } from "next/server";

import { checkApiLimit, increaseApiLimit } from "@/lib/api-limit";
import prismadb from "@/lib/prismadb";
import { checkSubscription } from "@/lib/subscription";

// Burst protection: AI calls per user per minute (the Assistant can make up to 4 per request).
export const RATE_LIMIT_PER_MINUTE = 12;

// Counts this user's logged AI calls in the last 60 seconds.
async function isRateLimited(userId: string) {
  try {
    const recent = await prismadb.usageLog.count({
      where: { userId, createdAt: { gte: new Date(Date.now() - 60_000) } },
    });
    return recent >= RATE_LIMIT_PER_MINUTE;
  } catch (error) {
    // If the check itself fails, let the request through rather than block everyone.
    console.log("[RATE_LIMIT_ERROR]", error);
    return false;
  }
}

type GuardResult =
  | { ok: true; userId: string; isPro: boolean }
  | { ok: false; response: NextResponse };

// Shared check for every AI route: signed in, not sending too fast, and either Pro or within the free limit.
export async function requireCredit(): Promise<GuardResult> {
  const { userId } = auth();

  if (!userId) {
    return { ok: false, response: new NextResponse("Unauthorized", { status: 401 }) };
  }

  // Run the three database checks at once instead of one after another.
  const [rateLimited, freeTrial, isPro] = await Promise.all([
    isRateLimited(userId),
    checkApiLimit(),
    checkSubscription(),
  ]);

  if (rateLimited) {
    return {
      ok: false,
      response: new NextResponse("Too many requests. Wait a minute and try again.", {
        status: 429,
        headers: { "Retry-After": "60" },
      }),
    };
  }


  if (!freeTrial && !isPro) {
    return { ok: false, response: new NextResponse("Free trial has ended.", { status: 403 }) };
  }

  return { ok: true, userId, isPro };
}

// Free users spend one credit per successful request; Pro users are unlimited.
export async function spendCredit(isPro: boolean, userId?: string) {
  if (!isPro) {
    await increaseApiLimit(userId);
  }
}
