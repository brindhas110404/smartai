import { gemini } from "./gemini";
import { MODELS } from "./models";

// Answers a question about an uploaded image (sent as a data URL).
export async function askAboutImage(imageDataUrl: string, question: string) {
  const response = await gemini.chat.completions.create({
    model: MODELS.vision,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: question },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ],
      },
    ],
  });

  return {
    answer: response.choices[0]?.message?.content ?? "",
    model: MODELS.vision,
    usage: {
      promptTokens: response.usage?.prompt_tokens,
      completionTokens: response.usage?.completion_tokens,
    },
  };
}
