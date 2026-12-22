// Compares the Smart Assistant planner on two gateway routes:
//   default = Gemini Flash-Lite first (what SmartAI uses now)
//   fast    = Groq first
// Uses the real planner prompt from lib/ai/router.ts and the gateway settings in .env.local.
// Run from the smartai folder:  node scripts/compare-planner.mjs
import fs from "node:fs";
import OpenAI from "openai";

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split("\n")
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")])
);
if (!env.LLM_GATEWAY_URL || !env.LLM_GATEWAY_KEY) throw new Error("LLM_GATEWAY_URL / LLM_GATEWAY_KEY missing in .env.local");

const src = fs.readFileSync("lib/ai/router.ts", "utf8");
const ROUTER_PROMPT = src.match(/const ROUTER_PROMPT = `([\s\S]*?)`;/)[1];
const TOOLS = ["conversation", "code", "image", "voice"];

const client = new OpenAI({ baseURL: env.LLM_GATEWAY_URL.replace(/\/+$/, "") + "/v1", apiKey: env.LLM_GATEWAY_KEY, timeout: 30_000, maxRetries: 0 });

const CASES = [
  ["hey", ["conversation"]],
  ["write a python function to reverse a string", ["code"]],
  ["draw a cat astronaut", ["image"]],
  ["read 'good morning' aloud", ["voice"]],
  ["write a haiku about rain and read it aloud", ["conversation", "voice"]],
  ["invent a logo idea for a coffee shop and draw it", ["conversation", "image"]],
];

async function plan(route, prompt) {
  const t = performance.now();
  try {
    const { data, response } = await client.chat.completions.create({
      model: route,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: ROUTER_PROMPT }, { role: "user", content: prompt }],
    }).withResponse();
    const ms = Math.round(performance.now() - t);
    const raw = data.choices[0]?.message?.content ?? "";
    let tools = null;
    try {
      const p = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, "").trim());
      const steps = Array.isArray(p.steps) ? p.steps : p.tool ? [p] : [];
      tools = steps.filter((s) => TOOLS.includes(s?.tool)).slice(0, 3).map((s) => s.tool);
    } catch { /* invalid JSON */ }
    return { ms, provider: response.headers.get("x-gateway-provider"), tools };
  } catch (e) {
    return { ms: Math.round(performance.now() - t), provider: "-", tools: null, error: `${e.status ?? ""} ${e.message}`.slice(0, 80) };
  }
}

const rows = [];
for (const route of ["default", "fast"]) {
  for (const [prompt, expected] of CASES) {
    const r = await plan(route, prompt);
    const ok = r.tools && JSON.stringify(r.tools) === JSON.stringify(expected);
    rows.push({ route, prompt: prompt.slice(0, 34), expected: expected.join("+"), got: r.tools ? r.tools.join("+") || "(none)" : r.error ?? "invalid JSON", ok: ok ? "yes" : "NO", ms: r.ms, provider: r.provider });
  }
}
console.table(rows);
for (const route of ["default", "fast"]) {
  const rs = rows.filter((r) => r.route === route);
  const ms = rs.map((r) => r.ms).sort((a, b) => a - b);
  console.log(`${route.padEnd(8)} correct ${rs.filter((r) => r.ok === "yes").length}/${rs.length}   median ${ms[Math.floor(ms.length / 2)]} ms   slowest ${ms.at(-1)} ms`);
}
