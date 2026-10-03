"use client";

import { MessageSquare } from "lucide-react";

import { ChatTool } from "@/components/chat-tool";

const ConversationPage = () => (
  <ChatTool
    kind="conversation"
    title="Conversation"
    description="Chat with Gemini about anything. Your chat stays here while you use other tools."
    icon={MessageSquare}
    iconColor="text-violet-500"
    bgColor="bg-violet-500/10"
    placeholder="Ask a question or start a conversation"
    examples={["Explain recursion with an example", "Give me 3 tips for a tech interview", "Summarize how DNS works"]}
    emptyLabel="No messages yet. Ask anything, or pick an example above."
  />
);

export default ConversationPage;
