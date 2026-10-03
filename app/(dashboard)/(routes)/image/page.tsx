"use client";

import axios from "axios";
import { Download, ImageIcon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { requestErrorMessage } from "@/lib/request-error";

import { ExamplePrompts } from "@/components/example-prompts";
import { Heading } from "@/components/heading";
import { Loader } from "@/components/loader";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProModal } from "@/hooks/use-pro-modal";
import { usePromptFromUrl } from "@/hooks/use-prompt-from-url";
import { useToolStore } from "@/hooks/use-tool-store";

const AMOUNTS = ["1", "2", "3", "4"];
const EXAMPLES = ["A cozy reading nook with rain outside", "Isometric illustration of a tiny city", "Portrait of a robot painter, oil painting"];

const download = (src: string, index: number) => {
  const link = document.createElement("a");
  link.href = src;
  link.download = `smartai-image-${index + 1}.jpg`;
  link.click();
};

const ImagePage = () => {
  const router = useRouter();
  const proModal = useProModal();
  const images = useToolStore((s) => s.images);
  const setImages = useToolStore((s) => s.setImages);
  const [prompt, setPrompt] = useState("");
  const [amount, setAmount] = useState("1");
  const [isLoading, setIsLoading] = useState(false);

  usePromptFromUrl(setPrompt);

  const generate = async (text: string) => {
    if (!text.trim() || isLoading) return;
    try {
      setIsLoading(true);
      setPrompt(text);
      const response = await axios.post("/api/image", { prompt: text, amount });
      setImages(response.data.map((image: { url: string }) => image.url));
    } catch (error: any) {
      if (error?.response?.status === 403) {
        proModal.onOpen();
      } else {
        toast.error(requestErrorMessage(error, "Image generation failed. Try again in a moment."));
      }
    } finally {
      setIsLoading(false);
      router.refresh();
    }
  };

  return (
    <div>
      <Heading
        title="Image Generation"
        description="Describe a picture and FLUX draws it. Up to four at a time."
        icon={ImageIcon}
        iconColor="text-pink-600"
        bgColor="bg-pink-600/10"
      />
      <div className="px-4 lg:px-8 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            generate(prompt);
          }}
          className="rounded-xl border bg-card p-2 pl-4 flex flex-col sm:flex-row gap-2 focus-within:ring-2 focus-within:ring-ring/40"
        >
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isLoading}
            placeholder="Describe the image you want"
            aria-label="Image description"
            className="flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
          />
          <Select value={amount} onValueChange={setAmount} disabled={isLoading}>
            <SelectTrigger className="sm:w-32" aria-label="Number of images">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {AMOUNTS.map((n) => (
                <SelectItem key={n} value={n}>
                  {n} {n === "1" ? "image" : "images"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit" disabled={isLoading || !prompt.trim()}>
            Generate
          </Button>
        </form>
        <ExamplePrompts examples={EXAMPLES} disabled={isLoading} onPick={generate} />

        {isLoading && (
          <div className="py-16">
            <Loader label="Drawing…" />
          </div>
        )}
        {images.length === 0 && !isLoading && <Empty label="Your images will appear here." icon={ImageIcon} />}
        {!isLoading && images.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {images.map((src, index) => (
              <figure key={index} className="rounded-xl overflow-hidden border bg-card">
                <div className="relative aspect-square">
                  <Image alt={`Generated image ${index + 1}`} fill src={src} className="object-cover" />
                </div>
                <figcaption className="p-2">
                  <Button variant="secondary" className="w-full" onClick={() => download(src, index)}>
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ImagePage;
