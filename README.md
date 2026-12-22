# SmartAI

An AI workspace built with Next.js 14. Users can chat, generate code, create images, turn text into speech, and ask questions about uploaded images. A **Smart Assistant** takes a single prompt, has a lightweight model plan one to three steps, and runs them as a chain (for example "write a poem and read it aloud" runs Conversation, then Voice). Every AI call is logged so users can see their own usage, latency, and token counts.

The whole stack runs on free tiers: Gemini for text and vision, Cloudflare Workers AI for images and speech, Neon for Postgres, and Stripe in test mode for subscriptions.

Text, code, planning and vision calls go through my [LLM gateway](https://github.com/brindhas110404/llm-gateway), which falls back from Gemini Flash-Lite to Gemini Flash to Groq when a provider is down or rate-limited. If the gateway itself cannot answer in time (5 seconds for a plan, 8 seconds for a streamed reply to start, 15 seconds for a full answer, for example while its free host wakes up), SmartAI calls Gemini directly and skips the gateway for the next minute while it wakes, so the app never depends on it to work. An UptimeRobot ping every 5 minutes keeps the gateway awake, so this backup is rarely needed. You can watch SmartAI's live traffic on the gateway's [dashboard](https://llm-gateway-z6fa.onrender.com/dashboard).

![SmartAI sends one Smart Assistant prompt; the LLM gateway dashboard counts two requests, the planner and the answer](docs/smartai-gateway-live.gif)

*Recorded live on 2026-12-22: one Smart Assistant prompt in SmartAI (right) shows up as two requests on the gateway's dashboard (left), the plan and then the answer.*

## Features

| Tool | What it does | Provider / model |
|---|---|---|
| Smart Assistant | Plans up to three chained steps across chat, code, image, and voice | Groq gpt-oss-120b via the LLM gateway as the planner (Gemini Flash-Lite as backup; a repeated prompt's plan comes from the gateway's cache) + the chosen tools |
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
- An animated landing-page demo of the router
- Clerk authentication, a free-tier limit per user, and Stripe checkout, billing portal, and webhooks for a Pro plan

## How a request flows

![How a Smart Assistant request flows: SmartAI checks the free limit, Groq plans the steps through the gateway's fast route, chat and code go through the gateway's default route (Gemini Flash-Lite, then Gemini Flash, then Groq), images and voice go to Cloudflare, and every call is logged in Neon. If the gateway is silent for 8 seconds (stream) or 15 seconds (full answer), SmartAI calls Gemini directly.](docs/request-flow.svg)

## How the Smart Assistant plans and routes requests

```mermaid
flowchart LR
    A[Prompt] --> B[Planner: Groq via the gateway returns a JSON plan]
    B --> S1[Step 1]
    S1 -->|"{previous}"| S2[Step 2]
    S2 -->|"{previous}"| S3[Step 3]
    S1 & S2 & S3 --- T[Conversation / Code / Image / Voice]
    B -.->|invalid or failed| C[Single conversation step]
    B & S1 & S2 & S3 --> H[(UsageLog)]
```

1. The planner gets a short system prompt and replies with `{ steps: [{ tool, input }], reason }`. Most requests are one step; chains are capped at three.
2. The plan is validated: unknown tools are dropped, the step count is capped, and malformed JSON or a planner error falls back to one conversation step, so the user always gets an answer.
3. Steps run in order. A later step can write `{previous}` in its input to receive the text the step before it produced.
4. The UI draws the route that was taken and shows each step's output, with a link to open that step in its own tool.
5. Every call, including the planner, is written to `UsageLog` with the model that actually answered (for example `gateway/groq-gpt-oss`, or a backup provider); tool calls are marked `routedBy: "assistant"`. A request costs one credit regardless of its step count.

The planning logic is in `lib/ai/router.ts` and the executor in `app/api/assistant/route.ts`.

### Choosing the planner model: Gemini vs Groq

The planner only has to return a short JSON plan, so speed matters more than size. I compared the two options through the LLM gateway with `scripts/compare-planner.mjs`, which sends the real planner prompt for six requests to each route and checks the plan against the expected tools.

| Route | Tried first | Correct plans | Median time | Slowest |
|---|---|---|---|---|
| `default` | Gemini Flash-Lite | 5 / 6 | 4,706 ms | 30,006 ms (timed out) |
| `fast` | Groq gpt-oss-120b | **6 / 6** | **616 ms** | **955 ms** |

![Terminal output of scripts/compare-planner.mjs: the default route gets 5 of 6 plans right with a 4.7 s median; the fast route gets 6 of 6 with a 0.6 s median](docs/planner-benchmark.png)

The planner now uses the `fast` route, so a Smart Assistant request starts its first step about 4 seconds sooner. One run of six prompts on 2026-12-22, so it is a small sample. During that run Gemini Flash-Lite was overloaded, so the gateway served the `default` route from Gemini Flash instead, and one request timed out when Flash stalled. That is part of the result: it shows the gateway falling back, and why a fast first choice helps. Run `node scripts/compare-planner.mjs` (with `LLM_GATEWAY_URL` and `LLM_GATEWAY_KEY` in `.env.local`) to repeat it.

The gateway also caches the `fast` route for an hour, so the same prompt asked again gets its plan back without a model call (measured in the gateway's README: 603 ms on the first request, 3 ms on a repeat).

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
| `lib/ai/` | Provider clients and one module per capability (text, image, speech, vision, router). `llm.ts` sends text and vision calls through the gateway with a direct-Gemini fallback. Models are configured in `lib/ai/models.ts`. |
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
