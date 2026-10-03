"use client";

import { SignUp } from "@clerk/nextjs";

import { useClerkAppearance } from "@/hooks/use-clerk-appearance";

export default function Page() {
  return <SignUp appearance={useClerkAppearance()} />;
}
