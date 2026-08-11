<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# egekaya-ai Agent Instructions

This file is the binding project contract for Codex, Claude Code, OpenCode, and their subagents in `/Users/egekaya/Documents/egekaya-ai`.

## Project and current-state sources

`egekaya-ai` is a Next.js App Router application for a bilingual Turkish/English personal AI assistant. The browser talks to the local `/api/chat` route; the server validates and rate-limits requests before forwarding them to an upstream webhook.

- Read this file first for every task.
- Use `README.md` for the current architecture, runtime, environment-variable names, and validation commands.
- Read only the directly relevant source and test files after graph discovery.
- Do not create a parallel roadmap, changelog, or `PROJECT_CONTEXT.md` unless the user explicitly requests one.
- Treat the upstream n8n workflow as outside this repository. Never claim to have inspected or changed it from repository evidence alone.

## Mandatory Codebase Memory workflow

Codebase Memory is mandatory for the main agent and every subagent on every repository task, including documentation, configuration, review, and one-line source changes. The exact project identity is:

- Root: `/Users/egekaya/Documents/egekaya-ai`
- Project: `Users-egekaya-Documents-egekaya-ai`

The fail-closed sequence is:

1. Run `list_projects`.
2. Select the entry by exact `root_path` match, not by a guessed or similar project name.
3. Run `index_status` for `Users-egekaya-Documents-egekaya-ai`.
4. If missing, stale, failed, or mapped to another root, index the exact root with `persistence:false`, then confirm `ready`.
5. Before reading source, run at least one task-specific `get_architecture`, `search_graph`, `trace_path`, or `search_code` query.
6. Read only the files directly identified by the graph and the task.
7. After any source, test, documentation, configuration, or agent-file edit, run `index_repository` on the exact root with `persistence:false`.
8. Finish by confirming `index_status=ready` for the exact root.

If MCP tools are unavailable, use the portable CLI fallback, for example:

```bash
codebase-memory-mcp cli list_projects '{}'
codebase-memory-mcp cli index_status '{"project":"Users-egekaya-Documents-egekaya-ai"}'
codebase-memory-mcp cli index_repository '{"repo_path":"/Users/egekaya/Documents/egekaya-ai","persistence":false}'
```

If neither MCP nor the CLI works, stop and report `BLOCKED: codebase-memory unavailable`. Do not silently replace graph discovery with broad `rg`, filesystem scans, or repeated repository reads. Project-deletion capabilities are forbidden.

`node_modules/` is protected from general discovery. After graph discovery, an agent implementing Next.js behavior may read only the task-relevant pages under `node_modules/next/dist/docs/`; it must not browse other dependency source or edit anything there.

## Project-manager orchestration model

The main agent acts as project manager and tech lead, not as an unbounded implementation agent:

1. Clarify the objective, acceptance criteria, affected surfaces, and approval gates.
2. Use Codebase Memory to identify routes, symbols, data flow, tests, and blast radius.
3. Delegate non-trivial or specialist work to the smallest suitable role below, with explicit file ownership.
4. Tell every subagent that it is not alone in the worktree and must preserve unrelated/user changes.
5. Review subagent results and diffs, run proportionate validation, and resolve cross-role conflicts.
6. Report outcome, changed files, validation, risks, and separately gated operator actions.

Small, single-file changes may be handled directly only when delegation adds no useful review or specialization; state that decision before editing. Read-only reviews must not mutate files. A role must not broaden its ownership without coordinator approval.

### Role routing

- `ai-project-manager`: read-only planning, scoping, task decomposition, handoffs, and final synthesis.
- `nextjs-ui-engineer`: chat UI, App Router client behavior, TR/EN presentation, browser storage, responsive behavior, and accessibility.
- `ai-chat-api-engineer`: `/api/chat`, request validation, upstream webhook contract, timeouts, response normalization, server rate limiting, and proxy identity.
- `security-privacy-reviewer`: read-only review of prompt/IP/session egress, Markdown/XSS, webhook boundaries, secrets, and privacy claims.
- `qa-accessibility-engineer`: read-only browser/regression/accessibility/localization validation and failure triage.
- `devops-runtime-engineer`: standalone Next.js runtime, Docker/Compose hardening, runtime configuration contracts, and deployment preparation.
- `github-release-manager`: the only role allowed to perform approved Git or GitHub mutations.

For Codex, map these specializations to the closest available named role or to a bounded worker with explicit file ownership. Do not create a separate persistent Codex agent directory.

## Product and security invariants

- `N8N_WEBHOOK_URL` is server-only. It must never enter browser bundles, client logs, public configuration, screenshots, or responses.
- Never read, print, edit, or request `.env*`, credentials, webhook URLs, tokens, cookies, certificate/key files, database/dump files, deployment state, or private production data. `.env.example` may be edited only when the user explicitly scopes environment-documentation work, but secret values remain forbidden.
- The browser's local daily message counter is a UX control, not a security boundary. Do not weaken, replace, or describe server-side rate limiting as equivalent to client quota tracking.
- Proxy-derived identity is trusted only when explicitly configured behind a trusted reverse proxy. Preserve conservative behavior for untrusted forwarded headers.
- Preserve bounded request size, prompt validation, upstream timeout, generic client-facing failures, and response normalization unless the user explicitly changes the contract.
- Prompt, IP-derived identity, and session metadata may leave the server only through the documented upstream request path and only to the configured server-side webhook. Do not add analytics, logs, or new egress without explicit approval.
- Render assistant Markdown safely. Do not enable raw HTML or introduce an XSS-capable renderer without an explicit security design and review.
- The current UI may reveal a normalized upstream response progressively, but this is not proof of upstream token streaming. Never claim “true token streaming,” SSE, WebSocket token delivery, or streaming n8n output unless the transport is actually implemented and verified end to end.
- Maintain Turkish and English behavior together. User-facing copy, errors, metadata, and accessibility labels must not silently diverge.

## Protected areas and mutation gates

- Preserve unrelated and pre-existing dirty-worktree changes; never reset, checkout, clean, overwrite, or delete them.
- Do not read or edit `.git/`, `.env*`, certificates, keys, databases, dumps, `node_modules/` outside the documented Next.js exception, `.next/`, `dist/`, `out/`, coverage artifacts, deployment credentials, or private runtime state.
- Do not run deploys, n8n mutations, production webhook calls, Docker/Compose restart/recreate, production migrations, DNS changes, provider changes, or destructive cleanup without separate explicit approval for the exact action.
- Local tests and builds are allowed when relevant, but do not start a persistent server or contact the real upstream webhook as a side effect.

## Git and GitHub workflow

Read-only Git inspection is allowed. `github-release-manager` exclusively owns `git add`, commits, branch creation/switching, push, PRs, merges, tags, releases, remote changes, and associated secret/staging checks.

- Every push, PR mutation, merge, tag/release publication, remote change, or destructive Git operation requires separate explicit approval.
- No other role may perform Git/GitHub mutations even when bundled with an implementation request.
- Deploy permission is never implied by a commit, push, PR, merge, or release request.

## Validation and handoff

Use the smallest sufficient validation set, expanding for shared or release-sensitive changes:

- `npm run lint`
- `npm run test`
- `npm run build`
- Focused browser checks for the affected TR/EN and accessibility flows
- `git diff --check`
- Codebase Memory re-index and final exact-root `ready` check after edits

Tests must not call the real webhook. Use mocks or controlled local fixtures. If the repository has no tests for a changed path, report the coverage gap rather than inventing a passing claim.

Every subagent handoff must contain:

- Outcome and owned scope.
- Files changed or reviewed.
- Validation commands and results.
- Security, privacy, accessibility, localization, and runtime risks that remain.
- Assumptions and any separately approval-gated next actions.
