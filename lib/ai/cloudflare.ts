// Minimal client for Cloudflare Workers AI's REST API.
export async function runCloudflareModel(model: string, input: Record<string, unknown>, timeoutMs = 20_000) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !token) {
    throw new Error("Cloudflare Workers AI is not configured");
  }

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
      // Fail fast with a clear error instead of hitting the 60-second function limit.
      signal: AbortSignal.timeout(timeoutMs),
    }
  );

  if (!res.ok) {
    throw new Error(`Cloudflare AI error ${res.status}: ${await res.text()}`);
  }

  return res;
}
