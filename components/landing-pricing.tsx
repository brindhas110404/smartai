"use client";

import { useAuth } from "@clerk/nextjs";
import { Check } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { MAX_FREE_COUNTS } from "@/constants";
import { cn } from "@/lib/utils";

const PLANS = [
  {
    name: "Free",
    price: "$0",
    note: "No card needed",
    features: [
      `${MAX_FREE_COUNTS} requests to try everything`,
      "All six tools, including the Smart Assistant",
      "Personal usage dashboard",
    ],
    cta: "Start for free",
    highlight: false,
  },
  {
    name: "Pro",
    price: "$10",
    note: "per month",
    features: ["Unlimited requests", "Multi-step chains with no cap on runs", "Manage or cancel anytime from Settings"],
    cta: "Get Pro",
    highlight: true,
  },
];

export const LandingPricing = () => {
  const { isSignedIn } = useAuth();

  return (
    <section id="pricing" className="px-4 sm:px-6 py-20 border-t scroll-mt-4">
      <h2 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-2xl">Start free, upgrade when you need more</h2>
      <div className="mt-10 grid gap-4 md:grid-cols-2 max-w-4xl">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={cn(
              "rounded-2xl border p-6 sm:p-8 flex flex-col",
              plan.highlight ? "bg-ink text-white border-ink dark:bg-secondary dark:border-signal/50" : "bg-card"
            )}
          >
            <h3 className="text-lg font-semibold">{plan.name}</h3>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-5xl font-bold tracking-tight">{plan.price}</span>
              <span className={cn("text-sm", plan.highlight ? "text-white/60" : "text-muted-foreground")}>{plan.note}</span>
            </p>
            <ul className="mt-6 space-y-3 flex-1">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-3 text-sm">
                  <Check className={cn("h-4 w-4 mt-0.5 shrink-0", plan.highlight ? "text-signal" : "text-foreground/70")} />
                  {feature}
                </li>
              ))}
            </ul>
            <Link href={isSignedIn ? (plan.highlight ? "/settings" : "/dashboard") : "/sign-up"} className="mt-8">
              <Button variant={plan.highlight ? "premium" : "outline"} className="w-full rounded-full">
                {plan.cta}
              </Button>
            </Link>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted-foreground max-w-4xl">
        This is a portfolio project: Pro checkout runs in Stripe test mode, so no real payment is taken.
      </p>
    </section>
  );
};

export const LandingCta = () => {
  const { isSignedIn } = useAuth();

  return (
    <section className="px-4 sm:px-6 pb-20">
      <div className="rounded-3xl bg-ink text-white dark:bg-card dark:border px-6 py-12 sm:px-12 sm:py-16 flex flex-col md:flex-row md:items-center gap-8 md:justify-between">
        <div className="max-w-xl">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Try a chain in one sentence</h2>
          <p className="mt-3 text-white/65">
            Ask for “a haiku about the ocean, read aloud” and watch the assistant write it, then speak it.
          </p>
        </div>
        <Link href={isSignedIn ? "/assistant?prompt=Write%20a%20haiku%20about%20the%20ocean%20and%20read%20it%20aloud" : "/sign-up"}>
          <Button variant="premium" size="lg" className="rounded-full px-8 w-full md:w-auto">
            {isSignedIn ? "Open Smart Assistant" : "Create a free account"}
          </Button>
        </Link>
      </div>
    </section>
  );
};
