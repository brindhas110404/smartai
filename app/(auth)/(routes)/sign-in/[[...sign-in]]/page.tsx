"use client";

import { SignIn } from "@clerk/nextjs";

import { useClerkAppearance } from "@/hooks/use-clerk-appearance";

export default function Page() {
  return <SignIn appearance={useClerkAppearance()} />;
}
