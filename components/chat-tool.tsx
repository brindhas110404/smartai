"use client";

import type { LucideIcon } from "lucide-react";
import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { requestErrorMessage } from "@/lib/request-error";

import { BotAvatar } from "@/components/bot-avatar";
import { ExamplePrompts } from "@/components/example-prompts";
import { Heading } from "@/components/heading";
import { Loader } from "@/components/loader";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { UserAvatar } from "@/components/user-avatar";
import { useProModal } from "@/hooks/use-pro-modal";
import { usePromptFromUrl } from "@/hooks/use-prompt-from-url";
import { useToolStore, type ChatMessage } from "@/hooks/use-tool-store";

interface ChatToolProps {
  kind: "conversation" | "code";
  title: string;
  description: string;
  icon: LucideIcon;
  iconColor: string;
  bgColor: string;
  placeholder: string;
  examples: string[];
  emptyLabel: string;
}

// Shared UI for the Conversation and Code tools: history, composer, examples.
export const ChatTool = ({ kind, title, description, icon, iconColor, bgColor, placeholder, examples, emptyLabel }: ChatToolProps) => {
  const router = useRouter();
  const proModal = useProModal();
  const messages = useToolStore((s) => s[kind]);
  const setMessages = useToolStore((s) => (kind === "code" ? s.setCode : s.setConversation));
  const clear = useToolStore((s) => s.clear);
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  usePromptFromUrl(setPrompt);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length, isLoading]);

  const send = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMessage: ChatMessage = { role: "user", content: text.trim() };
    const history = [...messages, userMessage];

    let replyStarted = false;
    try {
      setIsLoading(true);
      setMessages(history);
      setPrompt("");
      const response = await fetch(`/api/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      if (!response.ok || !response.body) {
        // Same shape as an axios error, so requestErrorMessage and the 403 check still work.
        throw { response: { status: response.status, data: await response.text() } };
      }

      // Show the reply as it streams in.
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        const snapshot = reply;
        if (!replyStarted) {
          replyStarted = true;
          setIsStreaming(true);
          setMessages((current) => [...current, { role: "assistant", content: snapshot }]);
        } else {
          setMessages((current) => [...current.slice(0, -1), { role: "assistant", content: snapshot }]);
        }
      }
      if (!replyStarted) throw { response: { status: 500 } };
    } catch (error: any) {
      setMessages((current) => current.slice(0, replyStarted ? -2 : -1));
      setPrompt(text);
      if (error?.response?.status === 403) {
        proModal.onOpen();
      } else {
        toast.error(requestErrorMessage(error, "The request failed. Try again in a moment."));
      }
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      router.refresh();
    }
  };

  return (
    <div>
      <Heading title={title} description={description} icon={icon} iconColor={iconColor} bgColor={bgColor} />
      <div className="px-4 lg:px-8 max-w-4xl space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(prompt);
          }}
          className="rounded-xl border bg-card p-2 pl-4 flex flex-col sm:flex-row gap-2 focus-within:ring-2 focus-within:ring-ring/40"
        >
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(prompt);
              }
            }}
            rows={1}
            disabled={isLoading}
            placeholder={placeholder}
            aria-label={placeholder}
            className="flex-1 resize-none bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground max-h-40"
          />
          <Button type="submit" disabled={isLoading || !prompt.trim()}>
            Send
          </Button>
        </form>

        <div className="flex items-center justify-between gap-2">
          {messages.length === 0 ? (
            <ExamplePrompts examples={examples} disabled={isLoading} onPick={send} />
          ) : (
            <>
              <span className="text-xs text-muted-foreground">Enter to send, Shift + Enter for a new line</span>
              <Button variant="ghost" size="sm" onClick={() => clear(kind)} disabled={isLoading}>
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                New chat
              </Button>
            </>
          )}
        </div>

        {messages.length === 0 && !isLoading && <Empty label={emptyLabel} icon={icon} />}

        <div className="space-y-3">
          {messages.map((message, index) =>
            message.role === "user" ? (
              <div key={index} className="flex justify-end gap-3">
                <div className="rounded-2xl rounded-tr-sm bg-secondary px-4 py-2.5 text-sm max-w-[85%] whitespace-pre-wrap">
                  {message.content}
                </div>
                <UserAvatar />
              </div>
            ) : (
              <div key={index} className="flex gap-3">
                <BotAvatar />
                <div className="rounded-2xl rounded-tl-sm border bg-card px-4 py-3 max-w-[calc(100%-2.75rem)] min-w-0">
                  <Markdown>{message.content}</Markdown>
                </div>
              </div>
            )
          )}
          {isLoading && !isStreaming && (
            <div className="py-6">
              <Loader label={kind === "code" ? "Writing code…" : "Thinking…"} />
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
};
