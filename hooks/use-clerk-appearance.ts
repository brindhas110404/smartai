"use client";

import { dark } from "@clerk/themes";
import { useTheme } from "next-themes";

// Makes Clerk's sign-in boxes and account menu follow the app's light/dark theme.
export const useClerkAppearance = () => {
  const { resolvedTheme } = useTheme();
  return {
    baseTheme: resolvedTheme === "dark" ? dark : undefined,
    variables: { colorPrimary: "hsl(38 91% 45%)", borderRadius: "0.625rem" },
  };
};
