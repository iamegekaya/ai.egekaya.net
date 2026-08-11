# Repository Summary

Ege Kaya AI is a **Next.js App Router** web application built as a **bilingual personal AI assistant**. Its purpose is to give visitors a conversational way to learn about **Ege Kaya's background, skills, projects, internships, and cybersecurity work**. The main stack is **Next.js 16, React 19, TypeScript, Tailwind CSS, Framer Motion, and react-markdown**. On the user side, the core experience is a polished **chat-first interface** with suggestion cards, localized UI, and profile-driven responses. On the backend, the app exposes an **`/api/chat`** route that validates requests, resolves language, applies rate limiting, and forwards prompts to an upstream webhook. Overall, this repository is positioned as a **public-facing beta release** of a personal AI assistant website.

---

# Suggested Release Tag

`v0.1.0`

This version level fits because the repository is currently versioned as **`0.1.0`**, there are **no existing release tags**, and the product is explicitly presented in the UI as an **early-access / beta** experience.

---

# Suggested Release Title

**v0.1.0: Public Beta of the Ege Kaya AI Assistant**

---

# Product-Marketing Release Draft

```md
## Overview

The first public beta of the **Ege Kaya AI Assistant** is now available. This release introduces a bilingual, chat-based web experience designed to help visitors learn more about Ege Kaya through a polished and accessible interface, while also adding the guardrails needed for a public-facing launch.

## What's New

- Introduces the first public version of the **Ege Kaya AI Assistant** as a conversational web experience.
- Adds **Turkish and English** support across interface copy, metadata, onboarding text, and chat responses.
- Launches a refined chat interface with **suggestion cards**, a streamlined composer, and **markdown-capable responses**.
- Includes a visible **beta onboarding modal** to set expectations for early-access usage.
- Adds a **daily message counter** to support a measured public beta rollout.
- Improves overall site completeness with a **localized 404 page** and clearer public-facing documentation.

## Highlights

- **Bilingual by default** with persistent language preference and request-based language detection.
- **Public-launch ready chat flow** with request validation, response normalization, and rate limiting.
- **Flexible backend integration** via a configurable webhook-based assistant pipeline.
- **Clean, modern presentation** tailored for a personal site and portfolio-driven use case.

## Notes

This release marks the beginning of the public beta. The assistant is designed to be helpful and informative, but responses may still be imperfect as the experience continues to evolve.
```

---

# Technical Release Notes Draft

```md
## Summary

Initial public beta release of a **Next.js 16 / React 19** personal-assistant web app with bilingual UI, a webhook-backed chat API, and runtime safeguards for public use.

## Technical Changes

- Added an App Router-based home experience that renders the chat UI and generates **localized metadata** from the active request language.
- Implemented **Turkish and English localization** with server-side language resolution and client-side language persistence.
- Added client-side chat UX features including:
  - suggestion cards
  - auto-resizing prompt input
  - submission locking
  - browser-local daily quota tracking
  - progressive assistant message reveal
- Implemented **`/api/chat`** with:
  - JSON-only request handling
  - prompt and session validation
  - request-size limits
  - localized error responses
  - upstream timeout handling
  - normalized JSON response parsing
- Added **in-memory per-process rate limiting** with optional trusted proxy header support through `TRUST_PROXY_HEADERS`.
- Restricted rendered markdown links to safe protocols and replaced inline images in assistant output with text placeholders.
- Added a localized **not-found** page and public README coverage for setup, environment variables, architecture, and available scripts.

## Developer Notes

- Requires **Node.js `>=20.9.0`**.
- Main stack: **Next.js 16.1.6, React 19.2.4, TypeScript, Tailwind CSS, Framer Motion, and react-markdown**.
- The upstream assistant integration is configured through **`N8N_WEBHOOK_URL`**.
- The upstream endpoint is expected to return JSON as either:
  - a JSON string, or
  - an object containing an `output` string
- Chat API responses are served with **`Cache-Control: no-store`**.
- Browser-local storage is used for:
  - language preference
  - session ID
  - daily quota state

## Compatibility / Usage Notes

- This is a **web application release**, not a library/package release.
- The built-in API rate limiter is **in-memory and per process**, so multi-instance deployments would require a shared backing store for stricter global enforcement.
- Daily usage limits are enforced in **browser-local state**, so they are scoped per browser/device rather than per authenticated account.
```

---

# Short Combined Variant

```md
## Overview

This release introduces the public beta of the **Ege Kaya AI Assistant**, a bilingual Next.js chat experience that helps visitors learn more about Ege Kaya's work, background, and interests. It includes Turkish and English localization, a polished chat-first interface, suggestion-driven prompts, and a webhook-backed **`/api/chat`** flow with validation, request-size limits, timeouts, and rate limiting. The release also adds beta onboarding, a visible daily message counter, a localized 404 page, and public setup documentation for contributors and deployers.
```

---

# Evidence / Reasoning

These release points were selected because they are directly supported by the repository itself:

- The project is clearly a **personal AI assistant website** based on the app structure, UI copy, and README.
- The strongest user-facing themes are **bilingual support**, **chat UX**, **public beta positioning**, and **site polish**.
- The strongest technical themes are the **webhook-backed chat route**, **request validation**, **rate limiting**, **localized server responses**, and **runtime safety measures**.
- The release is framed as **`v0.1.0`** because the repository version is `0.1.0`, there are no existing tags, and the UI explicitly describes the product as being in **beta**.

Intentionally excluded:

- Claims about model quality or accuracy beyond what the UI already states.
- Claims about true streaming, analytics, auth, database persistence, or production-scale infra not shown in the repo.
- Claims about test coverage or fully verified CI quality, since those are not clearly supported by the repository snapshot.

