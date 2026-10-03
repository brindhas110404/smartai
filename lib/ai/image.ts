import { runCloudflareModel } from "./cloudflare";
import { MODELS } from "./models";

// Generates one image with FLUX.1 schnell and returns it as a data URL.
export async function generateImage(prompt: string): Promise<string> {
  const res = await runCloudflareModel(MODELS.image, { prompt, steps: 4 });
  const data = await res.json();
  return `data:image/jpeg;base64,${data.result.image}`;
}
