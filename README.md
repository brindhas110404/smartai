# SmartAI

A Next.js dashboard for text conversation, code, image, music, and video generation. It brings several AI services into one interface with sign-in, usage limits, and optional subscriptions.

## Features

- Clerk authentication and protected dashboard routes
- OpenAI-powered conversation, code, and image endpoints
- Replicate-powered music and video endpoints
- Prisma models for usage limits and subscription status
- Stripe checkout, billing portal, and webhook handling
- Optional Crisp support widget

## Architecture

```mermaid
flowchart LR
    A[Browser] --> B[Next.js dashboard]
    B --> C[Clerk sign-in]
    B --> D[API routes]
    D --> E[OpenAI / Replicate]
    D --> F[Prisma + PostgreSQL]
    D --> G[Stripe]
```

## Run locally

1. Install Node.js and a PostgreSQL database.
2. Clone this repository and install dependencies:

   ```bash
   git clone https://github.com/brindhas110404/smartai.git
   cd smartai
   npm ci
   ```

3. Copy `.env.example` to `.env.local` and set credentials for the services you plan to use. Keep real values out of Git.
4. Prepare the database and start the app:

   ```bash
   npx prisma db push
   npm run dev
   ```

Open <http://localhost:3000>. Some features require paid third-party accounts. Stripe webhooks require a configured endpoint and signing secret. The optional Crisp widget stays disabled until `NEXT_PUBLIC_CRISP_WEBSITE_ID` is set.

## Main directories

| Path | Purpose |
|---|---|
| `app/(dashboard)/` | Generator pages and account settings |
| `app/api/` | AI generation and billing routes |
| `components/` | Shared interface components |
| `lib/` | Database, billing, and usage logic |
| `prisma/` | Database schema |
