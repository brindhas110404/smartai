// Tests for the Smart Assistant agent loop (lib/ai/agent.ts).
// A fake gateway plays the model: each test scripts what the model replies, so the tests
// need no API keys, cost nothing, and give the same result every run.
// Run from the smartai folder:  npm test
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

// ---- the fake model, behind a fake gateway ----
const requests = [];
const call = (id, name, args) => ({ id, type: "function", function: { name, arguments: JSON.stringify(args) } });
const reply = (msg) => ({
  id: "x", object: "chat.completion", created: 0, model: "m",
  choices: [{ index: 0, message: { role: "assistant", ...msg }, finish_reason: msg.tool_calls ? "tool_calls" : "stop" }],
  usage: { prompt_tokens: 10, completion_tokens: 5 },
});
const REJECT = { status: 400 };

function model(body) {
  const user = body.messages.find((m) => m.role === "user").content;
  const toolResults = body.messages.filter((m) => m.role === "tool").length;
  const first = toolResults === 0;
  switch (user) {
    case "hi":
      return reply({ content: "Hello! How can I help?" });
    case "draw a cat":
      return first ? reply({ content: null, tool_calls: [call("c1", "generate_image", { description: "a cat" })] }) : reply({ content: "Here is your cat." });
    case "haiku aloud":
      return first ? reply({ content: null, tool_calls: [call("c1", "read_aloud", { text: "Soft rain on the roof" })] }) : reply({ content: "Done." });
    case "fail image":
      return first ? reply({ content: null, tool_calls: [call("c1", "generate_image", { description: "x" })] }) : reply({ content: "Sorry, the image failed." });
    case "loop": // a model that never stops calling tools
      return body.tool_choice === "none" ? reply({ content: "Done after the limit." }) : reply({ content: null, tool_calls: [call("c" + toolResults, "write_code", { request: "step " + toolResults })] });
    case "bad tool":
      return first ? reply({ content: null, tool_calls: [call("c1", "launch_rocket", { x: 1 })] }) : reply({ content: "I can't do that." });
    case "reject": // the fast route rejects the first turn; the default route works
      if (body.model === "fast" && first) return REJECT;
      return first ? reply({ content: null, tool_calls: [call("c1", "read_aloud", { text: "sea haiku" })] }) : reply({ content: "Here it is." });
    case "switch": { // like Gemini refusing tool calls that Groq made earlier in the task
      if (body.model === "fast") return first ? reply({ content: null, tool_calls: [call("fc_groq1", "generate_image", { description: "logo" })] }) : REJECT;
      const hasToolHistory = body.messages.some((m) => m.role === "tool" || m.tool_calls);
      return hasToolHistory ? REJECT : reply({ content: "Here is your logo." });
    }
    default:
      return reply({ content: "?" });
  }
}

const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const parsed = JSON.parse(body);
    parsed.__cacheControl = req.headers["cache-control"] ?? "";
    requests.push(parsed);
    const out = model(parsed);
    res.writeHead(out === REJECT ? 400 : 200, { "content-type": "application/json" });
    res.end(JSON.stringify(out === REJECT ? { error: { message: "tool_use_failed" } } : out));
  });
});

// ---- the tools, faked ----
const BIG_IMAGE = "data:image/jpeg;base64," + "A".repeat(200_000);
async function runTool(tool, input) {
  if (input === "x") throw new Error("Workers AI 500");
  if (tool === "image") return { tool, input, type: "image", content: BIG_IMAGE };
  if (tool === "voice") return { tool, input, type: "audio", content: "data:audio/mpeg;base64,BBBB" };
  return { tool, input, type: "text", content: "```js\nconsole.log('" + input + "')\n```" };
}

let runAgent, describeTrace;
let usageTurns = 0;
const onUsage = () => usageTurns++;
const run = (prompt) => runAgent(prompt, runTool, onUsage);
const lastRequest = () => requests.at(-1);

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.LLM_GATEWAY_URL = `http://127.0.0.1:${server.address().port}`;
  process.env.LLM_GATEWAY_KEY = "test-key";
  process.env.GEMINI_API_KEY ??= "unused-in-tests";

  // Compile the real agent code to a temp folder, so the tests run exactly what the app runs.
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "agent-test-"));
  const files = ["agent", "llm", "models", "gemini"].map((f) => path.join("lib/ai", f + ".ts"));
  try {
    execFileSync("node", ["node_modules/typescript/bin/tsc", "--outDir", out, "--module", "commonjs", "--target", "es2020",
      "--esModuleInterop", "--skipLibCheck", "--noEmitOnError", "false", "--rootDir", "lib/ai", ...files], { stdio: "pipe" });
  } catch { /* errors about the @/ path alias are expected; the JavaScript is still written */ }

  const require = createRequire(import.meta.url);
  process.env.NODE_PATH = path.resolve("node_modules");
  require("node:module").Module._initPaths();
  // Calling Gemini directly would mean the gateway path failed, so make it fail loudly.
  const geminiPath = path.join(out, "gemini.js");
  require.cache[geminiPath] = { id: geminiPath, filename: geminiPath, loaded: true,
    exports: { gemini: {}, createWithFallback: async () => { throw new Error("direct Gemini should not be used"); } } };
  ({ runAgent, describeTrace } = require(path.join(out, "agent.js")));
});
after(() => server.close());

test("answers directly when no tool is needed", async () => {
  const r = await run("hi");
  assert.equal(r.turns, 1);
  assert.deepEqual(r.steps.map((s) => s.tool), ["conversation"]);
  assert.equal(describeTrace(r), "Answered directly (1 model turn)");
});

test("calls one tool, then gives a short answer", async () => {
  const r = await run("draw a cat");
  assert.deepEqual(r.steps.map((s) => s.type), ["image", "text"]);
  assert.equal(r.turns, 2);
  assert.match(describeTrace(r), /^Agent: generate_image, then answered/);
});

test("does not send image data back to the model", async () => {
  await run("draw a cat");
  const toolMessage = lastRequest().messages.find((m) => m.role === "tool");
  assert.ok(!toolMessage.content.includes("base64"));
  assert.ok(JSON.stringify(lastRequest()).length < 5_000, "the follow-up request should be small");
});

test("links each tool result to its call id", async () => {
  await run("draw a cat");
  assert.equal(lastRequest().messages.find((m) => m.role === "tool").tool_call_id, "c1");
});

test("passes the model's own text to read_aloud", async () => {
  const r = await run("haiku aloud");
  assert.equal(r.steps[0].type, "audio");
  assert.equal(r.steps[0].input, "Soft rain on the roof");
});

test("reports a failed tool to the model instead of crashing", async () => {
  const r = await run("fail image");
  const toolMessage = lastRequest().messages.find((m) => m.role === "tool");
  assert.match(toolMessage.content, /^error:/);
  assert.ok(r.trace.includes("generate_image (failed)"));
  assert.equal(r.steps.length, 1); // only the final answer
});

test("stops after 3 tool calls and forces an answer", async () => {
  const before = requests.length;
  const r = await run("loop");
  assert.equal(r.steps.filter((s) => s.tool === "code").length, 3);
  assert.equal(r.turns, 4);
  assert.deepEqual(requests.slice(before).map((b) => b.tool_choice), ["auto", "auto", "auto", "none"]);
});

test("rejects a tool name it does not know", async () => {
  const r = await run("bad tool");
  assert.equal(r.trace[0], "launch_rocket (bad call)");
  assert.equal(r.steps.length, 1);
});

test("retries a rejected turn once on the default route", async () => {
  const r = await run("reject");
  assert.equal(r.trace[0], "retried a rejected turn");
  assert.equal(r.steps[0].type, "audio");
  assert.match(describeTrace(r), /^Agent: read_aloud/); // the retry is not shown as a tool
});

test("after a provider switch, the retry sends earlier steps as plain text", async () => {
  const r = await run("switch");
  assert.deepEqual(r.steps.map((s) => s.type), ["image", "text"]);
  const retry = lastRequest();
  assert.equal(retry.model, "default");
  assert.ok(!retry.messages.some((m) => m.role === "tool" || m.tool_calls));
  assert.ok(retry.messages.some((m) => String(m.content).includes("You called generate_image")));
});

test("offers the tools and skips the gateway cache on every turn", () => {
  // The fast route is cached for an hour; a cached turn would replay an old answer to a new user.
  assert.ok(requests.length > 0);
  for (const b of requests) {
    assert.equal(b.tools?.length, 3);
    assert.match(b.__cacheControl, /no-cache/);
  }
});

test("reports every successful model turn for usage logging", async () => {
  usageTurns = 0;
  await run("hi");         // 1 turn
  await run("draw a cat"); // 2 turns
  await run("loop");       // 4 turns
  assert.equal(usageTurns, 7);
});
