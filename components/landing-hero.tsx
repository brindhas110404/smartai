"use client";

import { useAuth } from "@clerk/nextjs";
import Link from "next/link";

import { SwitchboardDemo } from "@/components/switchboard-demo";
import { Button } from "./ui/button";

export const LandingHero = () => {
  const { isSignedIn } = useAuth();

  return (
    <section className="px-4 sm:px-6 pt-10 pb-20 md:pt-16 md:pb-28 grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:items-center">
      <div className="space-y-6 max-w-xl">
        <h1 className="text-[2.6rem] leading-[1.05] sm:text-6xl font-extrabold tracking-[-0.03em]">
          Ask once. SmartAI picks the tools.
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed">
          Chat, code, images, voice, and vision in one workspace. An agent reads each request, calls the right tool,
          checks the result, and chains several when needed.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href={isSignedIn ? "/assistant" : "/sign-up"}>
            <Button variant="premium" size="lg" className="w-full sm:w-auto rounded-full px-7">
              {isSignedIn ? "Open Smart Assistant" : "Start for free"}
            </Button>
          </Link>
          <Link href="#tools">
            <Button variant="outline" size="lg" className="w-full sm:w-auto rounded-full px-7">
              See all tools
            </Button>
          </Link>
        </div>
        <p className="text-sm text-muted-foreground">Free to try. No credit card required.</p>
      </div>
      <SwitchboardDemo />
    </section>
  );
};
