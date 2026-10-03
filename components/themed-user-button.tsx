"use client";

import { UserButton } from "@clerk/nextjs";

import { useClerkAppearance } from "@/hooks/use-clerk-appearance";

export const ThemedUserButton = () => {
  const appearance = useClerkAppearance();
  return <UserButton afterSignOutUrl="/" appearance={appearance} />;
};
