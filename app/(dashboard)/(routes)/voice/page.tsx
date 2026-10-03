"use client";

import axios from "axios";
import { Mic } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { requestErrorMessage } from "@/lib/request-error";

import { Heading } from "@/components/heading";
import { Loader } from "@/components/loader";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProModal } from "@/hooks/use-pro-modal";
import { useToolStore } from "@/hooks/use-tool-store";
import { usePromptFromUrl } from "@/hooks/use-prompt-from-url";
import { ExamplePrompts } from "@/components/example-prompts";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "zh", label: "Chinese" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
];

const MAX_CHARS = 1000;

const EXAMPLES = ["Welcome to SmartAI, your all-in-one AI workspace.", "Hola, ¿cómo estás hoy?", "Bonjour et bienvenue."];

const VoicePage = () => {
  const router = useRouter();
  const proModal = useProModal();
  const { text, lang, audio } = useToolStore((s) => s.voice);
  const setVoice = useToolStore((s) => s.setVoice);
  const setText = (value: string) => setVoice({ text: value });
  const setLang = (value: string) => setVoice({ lang: value });
  const setAudio = (value?: string) => setVoice({ audio: value });
  const [isLoading, setIsLoading] = useState(false);

  usePromptFromUrl((prompt) => setText(prompt));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    try {
      setIsLoading(true);
      setAudio(undefined);
      const response = await axios.post("/api/voice", { text, lang });
      setAudio(response.data.audio);
    } catch (error: any) {
      if (error?.response?.status === 403) {
        proModal.onOpen();
      } else {
        toast.error(requestErrorMessage(error, "Speech generation failed. Try again in a moment."));
      }
    } finally {
      setIsLoading(false);
      router.refresh();
    }
  };

  return (
    <div>
      <Heading
        title="Voice"
        description="Turn text into natural speech in six languages."
        icon={Mic}
        iconColor="text-emerald-500"
        bgColor="bg-emerald-500/10"
      />
      <div className="px-4 lg:px-8 max-w-3xl">
        <form onSubmit={onSubmit} className="rounded-xl border bg-card w-full p-4 focus-within:ring-2 focus-within:ring-ring/40 space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
            disabled={isLoading}
            rows={4}
            placeholder="Welcome to SmartAI. This sentence was turned into speech."
            className="w-full resize-none bg-transparent text-sm outline-none"
          />
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
            <span className="text-xs text-muted-foreground">
              {text.length}/{MAX_CHARS}
            </span>
            <div className="flex gap-2">
              <Select value={lang} onValueChange={setLang} disabled={isLoading}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l.value} value={l.value}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit" disabled={isLoading || !text.trim()}>
                Generate
              </Button>
            </div>
          </div>
        </form>
        <ExamplePrompts examples={EXAMPLES} disabled={isLoading} onPick={(example) => setText(example)} />
<div className="space-y-4 mt-4">
          {isLoading && (
            <div className="py-10">
              <Loader label="Recording…" />
            </div>
          )}
          {!audio && !isLoading && <Empty label="Type some text and press Generate to hear it." icon={Mic} />}
          {audio && <audio controls autoPlay className="w-full mt-8" src={audio} />}
        </div>
      </div>
    </div>
  );
};

export default VoicePage;
