"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { AssistantResult } from "@/lib/assistant-types";

export type ChatMessage = { role: "user" | "assistant"; content: string };

type Updater<T> = T | ((current: T) => T);
const apply = <T,>(value: Updater<T>, current: T): T =>
  typeof value === "function" ? (value as (c: T) => T)(current) : value;

interface ToolState {
  conversation: ChatMessage[];
  code: ChatMessage[];
  images: string[];
  voice: { text: string; lang: string; audio?: string };
  vision: { image?: string; question: string; answer?: string };
  assistant: AssistantResult[];

  setConversation: (v: Updater<ChatMessage[]>) => void;
  setCode: (v: Updater<ChatMessage[]>) => void;
  setImages: (v: Updater<string[]>) => void;
  setVoice: (v: Partial<ToolState["voice"]>) => void;
  setVision: (v: Partial<ToolState["vision"]>) => void;
  setAssistant: (v: Updater<AssistantResult[]>) => void;
  clear: (tool: "conversation" | "code" | "images" | "assistant") => void;
}

// Keeps each tool's results while you move between pages.
// Text history also survives a refresh (sessionStorage); images and audio stay in memory
// because they are large data URLs.
export const useToolStore = create<ToolState>()(
  persist(
    (set) => ({
      conversation: [],
      code: [],
      images: [],
      voice: { text: "", lang: "en" },
      vision: { question: "" },
      assistant: [],

      setConversation: (v) => set((s) => ({ conversation: apply(v, s.conversation) })),
      setCode: (v) => set((s) => ({ code: apply(v, s.code) })),
      setImages: (v) => set((s) => ({ images: apply(v, s.images) })),
      setVoice: (v) => set((s) => ({ voice: { ...s.voice, ...v } })),
      setVision: (v) => set((s) => ({ vision: { ...s.vision, ...v } })),
      setAssistant: (v) => set((s) => ({ assistant: apply(v, s.assistant).slice(0, 20) })),
      clear: (tool) => set({ [tool]: [] } as Partial<ToolState>),
    }),
    {
      name: "smartai-tools",
      skipHydration: true,
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({
        conversation: s.conversation.slice(-40),
        code: s.code.slice(-40),
        voice: { text: s.voice.text, lang: s.voice.lang },
      }),
    }
  )
);
