"use client";

import { useEffect } from "react";

// Reads ?prompt=... once on load so other pages can hand a prompt to this tool.
export const usePromptFromUrl = (onPrompt: (prompt: string) => void) => {
  useEffect(() => {
    const prompt = new URLSearchParams(window.location.search).get("prompt");
    if (prompt) onPrompt(prompt.slice(0, 1000));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};
