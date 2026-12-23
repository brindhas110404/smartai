// Checks the Smart Assistant agent against the real model through the LLM gateway:
// does it pick the right tools, how many model turns does it take, and how long.
// Tools are simulated (no images or audio are generated), so it spends no Cloudflare quota.
// Each run adds a short tag to the prompts: the gateway caches the planner route for an hour,
// and without the tag a repeat run would replay the previous run's first turns from the cache.
// Run from the smartai folder:  node scripts/agent-check.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

for (const line of fs.readFileSync(".env.local", "utf8").split("\n")) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

// Compile the real agent code (lib/ai) to a temp folder so this script runs exactly what the app runs.
const out = fs.mkdtempSync(path.join(os.tmpdir(), "agent-check-"));
const files = ["agent", "llm", "models", "gemini"].map((f) => path.join("lib/ai", f + ".ts"));
try {
  execFileSync("node", ["node_modules/typescript/bin/tsc", "--outDir", out, "--module", "commonjs", "--target", "es2020",
    "--esModuleInterop", "--skipLibCheck", "--noEmitOnError", "false", "--rootDir", "lib/ai", ...files], { stdio: "pipe" });
} catch { /* type errors about path aliases are expected; the JavaScript is still written */ }
process.env.NODE_PATH = path.resolve("node_modules");
const require = createRequire(import.meta.url);
require("node:module").Module._initPaths();
const { runAgent, describeTrace } = require(path.join(out, "agent.js"));

const CASES = [
  ["what is a hash map? one sentence", []],
  ["write a haiku about rain", []],
  ["write a python function to reverse a string", ["write_code"]],
  ["draw a cat wearing a hat", ["generate_image"]],
  ["read this aloud: good morning everyone", ["read_aloud"]],
  ["write a haiku about the sea and read it aloud", ["read_aloud"]],
  ["invent a logo idea for a coffee shop and draw it", ["generate_image"]],
  ["write a JavaScript debounce function", ["write_code"]],
];
const fakeTool = async (tool, input) =>
  tool === "image" ? { tool, input, type: "image", content: "data:image/jpeg;base64,AAAA" }
  : tool === "voice" ? { tool, input, type: "audio", content: "data:audio/mpeg;base64,AAAA" }
  : { tool, input, type: "text", content: "```\n// code for: " + input.slice(0, 60) + "\n```" };

const tag = Math.random().toString(36).slice(2, 8);
const rows = [];
for (const [prompt, expected] of CASES) {
  const t0 = Date.now();
  try {
    const r = await runAgent(`${prompt} (test ${tag})`, fakeTool);
    const used = r.trace.filter((t) => t !== "answer" && !t.startsWith("retried"));
    const retried = r.trace.some((t) => t.startsWith("retried"));
    const ok = JSON.stringify(used) === JSON.stringify(expected);
    rows.push({ prompt, ok, used: (used.join(", ") || "none") + (retried ? " (retry)" : ""), turns: r.turns, ms: Date.now() - t0, model: [...new Set(r.models)].join(" ") });
  } catch (e) {
    rows.push({ prompt, ok: false, used: "ERROR", turns: 0, ms: Date.now() - t0, model: "" });
    console.log(`  error on "${prompt}": ${e?.status ?? ""} ${e?.message ?? e} | attempts: ${e?.headers?.["x-gateway-attempts"] ?? "?"}`);
  }
}
console.log("prompt".padEnd(50), "ok", "tools used".padEnd(26), "turns", "  time", " model");
for (const r of rows) console.log(r.prompt.slice(0, 49).padEnd(50), r.ok ? "✓ " : "✗ ", r.used.slice(0, 25).padEnd(26), String(r.turns).padStart(5), (r.ms + " ms").padStart(8), "", r.model);
const ms = rows.map((r) => r.ms).sort((a, b) => a - b);
console.log(`\nright tools: ${rows.filter((r) => r.ok).length}/${rows.length}   median ${ms[Math.floor(ms.length / 2)]} ms   slowest ${ms.at(-1)} ms`);
fs.rmSync(out, { recursive: true, force: true });
