"use client";

import { Code } from "lucide-react";

import { ChatTool } from "@/components/chat-tool";

const CodePage = () => (
  <ChatTool
    kind="code"
    title="Code Generation"
    description="Describe what you need in plain English and get working code back."
    icon={Code}
    iconColor="text-green-600"
    bgColor="bg-green-600/10"
    placeholder="Describe the code you need"
    examples={["React hook that debounces a value", "Python script to rename files by date", "SQL query for top 5 customers by revenue"]}
    emptyLabel="No code yet. Describe a function, script, or query to get started."
  />
);

export default CodePage;
