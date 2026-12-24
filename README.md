# SmartAI

[![tests](https://github.com/brindhas110404/smartai/actions/workflows/tests.yml/badge.svg)](https://github.com/brindhas110404/smartai/actions/workflows/tests.yml)

An AI workspace built with Next.js 14. Users can chat, generate code, create images, turn text into speech, and ask questions about uploaded images. A **Smart Assistant** takes a single prompt and runs an agent: the model calls tools for code, images or speech, sees each result, and decides what to do next until it can answer (for example "write a poem and read it aloud" writes the poem, then calls the voice tool). Every AI call is logged so users can see their own usage, latency, and token counts.

The whole stack runs on free tiers: Gemini for text and vision, Cloudflare Workers AI for images and speech, Neon for Postgres, and Stripe in test mode for subscriptions.

Text, code, agent and vision calls go through my [LLM gateway](https://github.com/brindhas110404/llm-gateway), which falls back from Gemini Flash-Lite to Gemini Flash to Groq when a provider is down or rate-limited. If the gateway itself cannot answer in time (5 seconds for a plan, 8 seconds for a streamed reply to start, 15 seconds for a full answer, for example while its free host wakes up), SmartAI calls Gemini directly and skips the gateway for the next minute while it wakes, so the app never depends on it to work. An UptimeRobot ping every 5 minutes keeps the gateway awake, so this backup is rarely needed. You can watch SmartAI's live traffic on the gateway's [dashboard](https://llm-gateway-z6fa.onrender.com/dashboard).

![SmartAI sends one Smart Assistant prompt; the LLM gateway dashboard counts two requests, the planner and the answer](docs/smartai-gateway-live.gif)

*Recorded live on 2026-12-22: one Smart Assistant prompt in SmartAI (right) shows up as two requests on the gateway's dashboard (left), the plan and then the answer. This was recorded with version 1 of the Smart Assistant (a planner); the agent that replaced it is described below.*

## Features

| Tool | What it does | Provider / model |
|---|---|---|
| Smart Assistant | An agent: answers directly or calls tools (code, image, voice), sees each result, and decides the next step, with up to 3 tool calls | Groq gpt-oss-120b via the LLM gateway (Gemini Flash-Lite as backup) + the tools it calls |
| Conversation | Multi-turn chat with markdown answers | Gemini Flash-Lite via the LLM gateway (backups: Gemini Flash, Groq) |
| Code Generation | Code answers in markdown blocks | Gemini Flash-Lite via the LLM gateway (backups: Gemini Flash, Groq) |
| Image Generation | One to four images per prompt | FLUX.1 schnell on Cloudflare Workers AI |
| Voice | Text-to-speech in English and Spanish | Deepgram Aura on Cloudflare Workers AI |
| Vision | Upload an image and ask about it (resized in the browser first) | Gemini Flash-Lite via the LLM gateway (backup: Gemini Flash) |
| Usage | Per-user calls, tokens, latency, success rate, and recent requests | Postgres via Prisma |

Also included:

- Light and dark themes, with a navy and amber design system and a custom logo
- A command menu (Ctrl/Cmd + K) to jump to any page or send a question to the Assistant
- Tool results that stay put while you move between pages (chat history also survives a refresh)
- An animated landing-page demo of the agent choosing tools
- Clerk authentication, a free-tier limit per user, and Stripe checkout, billing portal, and webhooks for a Pro plan

## How a request flows

![How a Smart Assistant request flows: SmartAI checks the free limit, an agent on Groq (through the gateway's fast route) answers or calls tools in a loop, chat and code go through the gateway's default route (Gemini Flash-Lite, then Gemini Flash, then Groq), images and voice go to Cloudflare, and every call is logged in Neon. If the gateway is silent for 8 seconds (stream) or 15 seconds (full answer), SmartAI calls Gemini directly.](docs/request-flow.svg)

## How the Smart Assistant works: from a planner to an agent

### Version 1: plan first, then run

A small model read the prompt and replied with a JSON plan, `{ steps: [{ tool, input }], reason }`, of up to three steps. SmartAI checked the plan (unknown tools dropped, at most three steps, bad JSON fell back to one conversation step) and ran the steps in order, passing each step's text to the next through a `{previous}` placeholder.

#### Choosing the planner model: Gemini vs Groq

The planner only has to return a short JSON plan, so speed matters more than size. I compared the two options through the LLM gateway with `scripts/compare-planner.mjs`, which sends the real planner prompt for six requests to each route and checks the plan against the expected tools.

| Route | Tried first | Correct plans | Median time | Slowest |
|---|---|---|---|---|
| `default` | Gemini Flash-Lite | 5 / 6 | 4,706 ms | 30,006 ms (timed out) |
| `fast` | Groq gpt-oss-120b | **6 / 6** | **616 ms** | **955 ms** |

![Terminal output of scripts/compare-planner.mjs: the default route gets 5 of 6 plans right with a 4.7 s median; the fast route gets 6 of 6 with a 0.6 s median](docs/planner-benchmark.png)

The planner moved to the `fast` route, so a Smart Assistant request started its first step about 4 seconds sooner. The agent (version 2) kept that route. One run of six prompts on 2026-12-22, so it is a small sample. During that run Gemini Flash-Lite was overloaded, so the gateway served the `default` route from Gemini Flash instead, and one request timed out when Flash stalled. That is part of the result: it shows the gateway falling back, and why a fast first choice helps. Run `node scripts/compare-planner.mjs` (with `LLM_GATEWAY_URL` and `LLM_GATEWAY_KEY` in `.env.local`) to repeat it.

The gateway also caches the `fast` route for an hour, so the same prompt asked again gets its plan back without a model call (measured in the gateway's README: 603 ms on the first request, 3 ms on a repeat).

### What was missing

The plan was fixed before anything ran. If the image service failed, the planner never found out, so it could not tell the user or try something else. A later step could not depend on what an earlier step actually produced beyond pasting its text forward. And the planner rewrote the user's prompt for every step, which once turned "write a haiku about rain" into a reply with no haiku in it.

### Version 2: an agent loop

```mermaid
flowchart LR
    P[Prompt] --> M{Model on Groq,<br/>via the gateway}
    M -->|answers| A[Final answer]
    M -->|calls a tool| T[write_code / generate_image / read_aloud]
    T -->|result or error| M
    M -.->|turn rejected| R[Retry once on Gemini,<br/>earlier steps as plain text]
    R --> M
```

The model now works in a loop (`lib/ai/agent.ts`). It answers directly, or calls one of three tools and sees the result before deciding what to do next:

- **Tools:** `write_code`, `generate_image` and `read_aloud`, described to the model as function definitions. Plain questions and writing get a direct answer.
- **Limits:** at most 3 tool calls; the last turn is forced to answer (`tool_choice: "none"`), so a request can never loop.
- **Failures go back to the model:** a failed tool comes back as an error message the model reads and reports, and an unknown tool name is rejected instead of crashing the request.
- **Small messages:** images and audio are data URLs of hundreds of kilobytes, so the model only hears "the image was created and is shown to the user".
- **If everything fails,** the user still gets a plain conversation answer.
- **Always fresh:** the gateway caches its `fast` route for an hour, which suited the planner (same prompt, same plan) but not an agent: a second person asking for the same haiku would have been handed the first person's. Every agent turn sends `Cache-Control: no-cache`, so the model answers each request anew.

The page shows what the agent did under each answer, for example *"Agent: generate_image, then answered (2 model turns)"*. One request still costs one credit, and every model turn is logged on the Usage page as "Assistant agent".

#### Demo: the agent in the app

Two requests in the app on 2026-12-22, each showing the agent's trace under the prompt:

| One tool | A chain: the model writes, then a tool reads it aloud |
|---|---|
| ![Smart Assistant: "draw a cat wearing a hat" calls generate_image, then answers](docs/agent-cat.png) | ![Smart Assistant: "write a haiku about the sea and read it aloud" writes the haiku, calls read_aloud, and shows the words under the audio](docs/agent-haiku.png) |

### Getting the agent right

`scripts/agent-check.mjs` runs the real agent code against the real model through the gateway for 8 prompts (2 should be answered directly, 6 need a specific tool) and checks which tools it picked. Tools are simulated, so it spends no image or voice quota. Each run tags its prompts, so the gateway's cache cannot replay an earlier run.

| Run | Right tools | What happened | Fix |
|---|---|---|---|
| 1 | 6 / 8 | Called `write_code` twice for one request; one chain failed with a 400 | Told the model not to repeat a tool that already succeeded, and retried a rejected turn once on another route |
| 2 | 6 / 8 | Wrote code itself instead of using `write_code`; the retry still failed with a 400 | Found the cause: when a task switched from Groq to Gemini mid-way, Gemini 3 rejected tool calls it had not made (it expects its own signature on each). The retry now rewrites earlier steps as plain text, and the prompt says to always use `write_code` for code |
| 3 | **8 / 8** | Median 1.3 s per request. One request hit the provider switch for real and was rescued by the retry | |

Three runs of eight prompts on 2026-12-22, so a small sample, and results vary a little between runs. Run `node scripts/agent-check.mjs` (with `LLM_GATEWAY_URL` and `LLM_GATEWAY_KEY` in `.env.local`) to repeat it.

### Testing the loop

Until now SmartAI had no automated tests: changes were checked by hand in the app and by the benchmark scripts above. The agent is the part most likely to break quietly (a model that keeps calling tools, a tool that fails, a provider that rejects a turn), so it now has 12 tests in `tests/agent.test.mjs`. A fake gateway plays the model, so they need no API keys, cost nothing, and give the same result every run. They cover direct answers, one tool, chains, a failing tool, the 3-call limit, an unknown tool, a rejected turn, a provider switch, that image data is never sent back to the model, and that every turn skips the gateway's cache.

GitHub Actions runs the type check, lint and these tests on every push (badge at the top). Run them locally with `npm test`.

## Architecture

```mermaid
flowchart LR
    Browser --> Next[Next.js app router]
    Next --> Clerk[Clerk auth]
    Next --> API[API routes]
    API --> Guard[lib/guard: auth + free limit / Pro]
    API --> GW[LLM gateway]
    GW --> Gemini[Gemini API]
    GW --> Groq[Groq]
    API -. if the gateway is unreachable .-> Gemini
    API --> CF[Cloudflare Workers AI]
    API --> DB[(Neon Postgres via Prisma)]
    API --> Stripe
```

| Path | Purpose |
|---|---|
| `lib/ai/` | Provider clients and one module per capability (text, image, speech, vision, and the Assistant's agent loop in `agent.ts`; `router.ts` is the version 1 planner, kept for `scripts/compare-planner.mjs`). `llm.ts` sends text and vision calls through the gateway with a direct-Gemini fallback. Models are configured in `lib/ai/models.ts`. |
| `lib/guard.ts` | Shared auth and credit check used by every AI route |
| `lib/usage.ts` | `trackUsage()` wraps each AI call and records latency, tokens, and success |
| `lib/tools.ts` | Single list of tools used by the sidebar, dashboard, command menu, and landing page |
| `hooks/use-tool-store.ts` | Zustand store that keeps tool results between pages |
| `app/api/` | AI, billing, and webhook routes |
| `app/(dashboard)/` | Tool pages, usage dashboard, settings |
| `prisma/schema.prisma` | `UserApiLimit`, `UserSubscription`, `UsageLog` |

## Run locally

Requirements: Node.js 18+, and free accounts on Clerk, Neon, Google AI Studio, Cloudflare, and Stripe (test mode).

```bash
git clone https://github.com/brindhas110404/smartai.git
cd smartai
npm ci
cp .env.example .env.local   # fill in your keys
```

Prisma's CLI reads `.env`, so also copy the two database lines there:

```bash
grep -E "^(DATABASE_URL|DIRECT_URL)=" .env.local > .env
npx prisma db push
npm run dev
```

Open http://localhost:3000.

To test the Pro upgrade locally, forward Stripe webhooks with the Stripe CLI and pay with the test card `4242 4242 4242 4242`:

```bash
stripe listen --events checkout.session.completed,invoice.payment_succeeded \
  --forward-to localhost:3000/api/webhook
```

Put the printed `whsec_...` value in `STRIPE_WEBHOOK_SECRET` and restart the dev server.

## Environment variables

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Stripe return URLs |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Authentication |
| `NEXT_PUBLIC_CLERK_*_URL` | Clerk sign-in/up pages and redirects |
| `DATABASE_URL`, `DIRECT_URL` | Neon pooled and direct connection strings |
| `GEMINI_API_KEY` | Chat, code, vision, and routing (directly, or as the fallback when the gateway is unreachable) |
| `LLM_GATEWAY_URL`, `LLM_GATEWAY_KEY` | Optional: send text and vision calls through the LLM gateway |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | Image generation and text-to-speech |
| `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET` | Subscriptions |
| `NEXT_PUBLIC_CRISP_WEBSITE_ID` | Optional support chat widget |

Keep real values out of Git. `.env` and `.env.local` are already ignored.
