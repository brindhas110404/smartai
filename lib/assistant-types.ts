// Shared between the Assistant API route and the Assistant page.
export type AssistantTool = "conversation" | "code" | "image" | "voice";

export interface AssistantStep {
  tool: AssistantTool;
  input: string;
  type: "text" | "image" | "audio";
  content: string;
}

export interface AssistantResult {
  prompt: string;
  reason: string;
  fallback: boolean;
  steps: AssistantStep[];
}
