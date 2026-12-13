import { Code, Eye, ImageIcon, MessageSquare, Mic, Sparkles, type LucideIcon } from "lucide-react";

export interface ToolInfo {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  color: string;
  bgColor: string;
}

// Single source of truth for the sidebar, dashboard, and upgrade modal.
export const TOOLS: ToolInfo[] = [
  {
    label: "Smart Assistant",
    description: "Ask anything; SmartAI picks the right tool for you.",
    href: "/assistant",
    icon: Sparkles,
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
  },
  {
    label: "Conversation",
    description: "Chat with Gemini about anything.",
    href: "/conversation",
    icon: MessageSquare,
    color: "text-violet-500",
    bgColor: "bg-violet-500/10",
  },
  {
    label: "Code Generation",
    description: "Generate code from plain-English prompts.",
    href: "/code",
    icon: Code,
    color: "text-green-700",
    bgColor: "bg-green-700/10",
  },
  {
    label: "Image Generation",
    description: "Turn a description into images with FLUX.",
    href: "/image",
    icon: ImageIcon,
    color: "text-pink-700",
    bgColor: "bg-pink-700/10",
  },
  {
    label: "Voice",
    description: "Turn text into natural speech in English or Spanish.",
    href: "/voice",
    icon: Mic,
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
  },
  {
    label: "Vision",
    description: "Upload an image and ask questions about it.",
    href: "/vision",
    icon: Eye,
    color: "text-orange-700",
    bgColor: "bg-orange-700/10",
  },
];
