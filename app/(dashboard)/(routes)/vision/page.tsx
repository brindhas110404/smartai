"use client";

import axios from "axios";
import { Eye, Upload } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { requestErrorMessage } from "@/lib/request-error";

import { BotAvatar } from "@/components/bot-avatar";
import { Heading } from "@/components/heading";
import { Loader } from "@/components/loader";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { useProModal } from "@/hooks/use-pro-modal";
import { useToolStore } from "@/hooks/use-tool-store";

const MAX_SIDE = 1024;

// Shrinks the image in the browser so uploads stay small and fast.
function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Not a valid image"));
      img.onload = () => {
        const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

const VisionPage = () => {
  const router = useRouter();
  const proModal = useProModal();
  const fileInput = useRef<HTMLInputElement>(null);
  const { image, question, answer } = useToolStore((s) => s.vision);
  const setVision = useToolStore((s) => s.setVision);
  const setImage = (value?: string) => setVision({ image: value });
  const setQuestion = (value: string) => setVision({ question: value });
  const setAnswer = (value?: string) => setVision({ answer: value });
  const [isLoading, setIsLoading] = useState(false);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file (PNG, JPEG, WebP, or GIF).");
      return;
    }
    try {
      setImage(await resizeImage(file));
      setAnswer(undefined);
    } catch {
      toast.error("That image couldn't be opened. Try a different file.");
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image) {
      toast.error("Upload an image first");
      return;
    }
    try {
      setIsLoading(true);
      setAnswer(undefined);
      const response = await axios.post("/api/vision", { image, question });
      setAnswer(response.data.answer);
    } catch (error: any) {
      if (error?.response?.status === 403) {
        proModal.onOpen();
      } else {
        toast.error(requestErrorMessage(error, "The question failed. Try again in a moment."));
      }
    } finally {
      setIsLoading(false);
      router.refresh();
    }
  };

  return (
    <div>
      <Heading
        title="Vision"
        description="Upload an image and ask questions about it."
        icon={Eye}
        iconColor="text-orange-700"
        bgColor="bg-orange-700/10"
      />
      <div className="px-4 lg:px-8 space-y-4">
        <form onSubmit={onSubmit} className="rounded-xl border bg-card w-full p-2 grid grid-cols-12 gap-2 focus-within:ring-2 focus-within:ring-ring/40">
          <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={onFile} />
          <Button
            type="button"
            variant="outline"
            className="col-span-12 lg:col-span-2"
            disabled={isLoading}
            onClick={() => fileInput.current?.click()}
          >
            <Upload className="w-4 h-4 mr-2" />
            {image ? "Change" : "Upload"}
          </Button>
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={isLoading}
            placeholder="What's in this image? (leave blank for a description)"
            className="col-span-12 lg:col-span-8 border-0 outline-none focus-visible:ring-0 focus-visible:ring-transparent"
          />
          <Button type="submit" className="col-span-12 lg:col-span-2" disabled={isLoading || !image}>
            Ask
          </Button>
        </form>

        {image && (
          <div className="relative w-full max-w-sm aspect-square rounded-lg overflow-hidden border">
            <Image src={image} alt="Uploaded image" fill className="object-contain" />
          </div>
        )}

        {isLoading && (
          <div className="py-10">
            <Loader label="Looking…" />
          </div>
        )}
        {!image && !isLoading && <Empty label="Upload a photo, screenshot, or chart, then ask a question about it." icon={Eye} />}
        {answer && (
          <div className="flex gap-3">
            <BotAvatar />
            <div className="rounded-2xl rounded-tl-sm border bg-card px-4 py-3 min-w-0">
              <Markdown>{answer}</Markdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VisionPage;
