# egekaya-ai

`egekaya-ai` is a Next.js App Router application for a bilingual personal AI assistant experience. It provides a chat-style frontend, a server-side `/api/chat` endpoint, and an upstream webhook integration that returns assistant responses.

The inspected codebase is focused on a personal-assistant use case with Turkish and English UI copy, client-side session and quota tracking, and server-side request validation and rate limiting.

## What the project does

- Renders a personal AI assistant chat interface with suggestion cards and a message composer.
- Supports Turkish (`tr`) and English (`en`) copy.
- Sends chat prompts to a server route at `/api/chat`.
- Forwards validated requests from that route to an external webhook configured by environment variable.
- Applies input validation, request size limits, and in-memory API rate limiting.
- Tracks a per-browser daily message counter in local storage for the UI.

## High-level architecture

1. The UI lives in the App Router and client components.
2. The browser posts prompts to `/api/chat`.
3. The server route validates the request, resolves language, applies rate limiting, and forwards the prompt upstream.
4. The upstream webhook returns JSON content that is normalized into the assistant reply shown in the chat UI.

## Important folders

```text
app/
  layout.tsx           Root layout and metadata
  page.tsx             Home route
  api/chat/route.ts    Server endpoint for chat requests

components/
  HomeClient.tsx       Main client chat experience
  PromptInput.tsx      Message composer
  MessageBubble.tsx    Markdown-rendered chat messages
  SuggestionCards.tsx  Quick-start prompts
  LanguageSwitcher.tsx Language toggle

lib/
  chat.shared.ts       Shared limits, validation, and session helpers
  server/chat-route.ts Server-side parsing, normalization, and rate limiting
  server/language.ts   Language resolution from cookies and headers
  translations.ts      Turkish and English UI text
  client-storage.ts    Safe local storage wrapper

public/
  profile.jpg          Public static image used by the UI
```

## Prerequisites

- Node.js `>= 20.9.0`
- npm compatible with the installed Node.js version

## Installation

```bash
npm install
```

Create a local environment file before running the app. Next.js will read `.env.local` or `.env`.

Example placeholders:

```bash
N8N_WEBHOOK_URL=<your-upstream-webhook-url>
TRUST_PROXY_HEADERS=false
RATE_LIMIT_SECRET=<optional-local-secret-if-used-outside-this-codebase>
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `N8N_WEBHOOK_URL` | Yes | Upstream webhook URL used by `/api/chat` to obtain assistant responses. |
| `TRUST_PROXY_HEADERS` | Optional | Enables forwarded-header IP detection for rate limiting. Set this only when the app is behind a trusted reverse proxy. |
| `RATE_LIMIT_SECRET` | Optional | Present in the inspected local environment, but not referenced by the checked-in application code. Keep it local if your surrounding infrastructure uses it. |

## Upstream webhook contract

The server route posts JSON to `N8N_WEBHOOK_URL` with chat data and session metadata. The inspected implementation expects the upstream response to be JSON and accepts either:

- a JSON string response, or
- a JSON object containing an `output` string

If the upstream endpoint is missing, times out, or returns an unexpected payload, the app returns a generic chat error to the client.

## Local development

Start the development server:

```bash
npm run dev
```

Then open the local URL printed by Next.js, which is typically [http://localhost:3000](http://localhost:3000).

## Production build and start

This repository supports the standard Next.js production flow:

```bash
npm run build
npm run start
```

No deployment platform configuration is documented in this README beyond those standard commands.

## Available scripts

- `npm run dev` starts the Next.js development server.
- `npm run build` creates the production build.
- `npm run start` serves the production build.
- `npm run lint` runs ESLint.
- `npm run test` runs Vitest. No test files were visible in the inspected repository snapshot.

## Notes for public publication

- Do not commit real `.env` files or copied secret values.
- Review all hard-coded public branding, links, and copy to confirm they are intended for a public repository.
- Review deployment and infrastructure files separately before publishing, especially anything that references real upstream services.
