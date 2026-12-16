# Handoff to the cloud agent

Written 2026-12-05. You are rebuilding Arture from scratch into an AI-native creative suite. Everything you need is in this repo.

## State right now

- v2 lives on `main` since 2026-12-14 (merged from `rebuild`, which is kept for history). The old app is gone.
- Phase 0 is mostly built (2026-12-05): `packages/schema`, `packages/engine` core, `packages/ui` tokens and themes. In progress: `apps/web` (Next.js 16 shell, Hono API, Better Auth), `packages/db`, `apps/sync` and `apps/agent` Workers.
- Layout: `apps/web` (Next UI + API + Better Auth), `apps/sync` (Worker, DocRoom DO), `apps/agent` (Worker, chat agent), `packages/schema`, `packages/engine`, `packages/ui`, `packages/db`. Later packages are created when needed. There is no `apps/api`.

## Zero-cost rule

Everything runs on free tiers: Vercel Hobby, Cloudflare Workers Free (Durable Objects with SQLite storage only), Neon free Postgres (Vercel Marketplace) in production, PGlite locally. Do not enable anything paid (no Queues, Containers or paid R2 unless confirmed free in `docs/research/12-cloudflare-free-tier.md`). AI uses Gemini and Groq free tiers first; the Vercel AI Gateway key is the paid fallback with a team budget of 5 USD per month. Never raise budgets.
- Research is done: 11 reports in `docs/research/` plus reference screenshots of rxresu.me in `docs/research/shots/` (desktop full page, hero, two scenes, mobile).
- The plan is `docs/PLAN.md`. The task queue is `docs/PROGRESS.md`. The rules are `CLAUDE.md`.

## First 30 minutes

```bash
git config user.name "Piyush Bagul"
git config user.email "piyushvbagul916@gmail.com"
git config core.hooksPath .githooks
git switch main
```
1. Read `CLAUDE.md` fully. The commit rules are enforced by `.githooks/commit-msg`: owner as author and committer, one subject line of 2 to 6 words, no body, no co-author, no AI mention. `.claude/settings.json` turns off attribution.
2. Read `docs/PLAN.md` sections 0 to 12, then skim the research file for whatever you start.
3. Start Phase 0 in `docs/PROGRESS.md`. Write the contracts first (`packages/schema`, `packages/ui` tokens). Then fan out per PLAN section 12, using worktrees for coding and Sonnet subagents for research, QA, audits and review.

## Secrets and env

- The repo is public: the root `.env` and `.env.local` are gitignored and hold every secret on your machine; production values live in Vercel (project `artureee`) and in the `arture-agent` Worker settings. Never print values or copy them anywhere except gitignored per-app files.
- `pnpm env:sync` writes the needed keys from the root `.env` into `apps/sync/.dev.vars`, `apps/agent/.dev.vars` and `apps/web/.env.local` (all gitignored).
- `pnpm env:vercel` pushes the photo and Cloudinary keys from the root `.env` to the linked Vercel project (preview and development; `--prod` adds production) through stdin, never printing them. Needs `VERCEL_TOKEN` in `.env` or the shell. Without the keys the Photos panel says which ones are missing.
- Present: Gemini (4 keys, free tier), OpenRouter (3), Groq (free tier), `AI_GATEWAY_API_KEY`, Cloudflare account id and AI token, Google OAuth, Unsplash, Pexels and Pixabay, Cloudinary (old assets only), and the generated `WS_TICKET_SECRET` and `BYOK_ENCRYPTION_KEY`. Pinecone and Pusher are present but unused in v2.
- Optional or empty until the owner fills them: the Azure OpenAI keys and `VERCEL_TOKEN`.
- Agent wiring (not secrets): the web reads `AGENT_HOST` (Worker host without scheme; dev default `localhost:8788`, unset on Vercel means the Ask dock says it is not connected). The agent's `WEB_ORIGINS` var in `apps/agent/wrangler.jsonc` lists the browser origins it accepts; add preview and production origins when it is deployed.
- Model roles are strings like `google:gemini-2.5-flash-lite`, `gateway:openai/gpt-5-nano`, `groq:<model>` or `mock`. Defaults use free tiers first. AI spend rules are in `CLAUDE.md`:
  - mocks in tests
  - `AI_LIVE=1` for live runs
  - a cap of 0.50 USD per command and 2 USD per day

## Run locally

```bash
pnpm install
pnpm env:sync     # copies keys from the root .env into gitignored per-app files
pnpm dev          # web (with API), sync and agent via turbo
pnpm check        # lint, dependency rules, typecheck, tests
```

## Vercel project setup

- Root directory: `apps/web`. Framework preset: Next.js.
- Install command: `pnpm install --frozen-lockfile` (runs from the repo root; keep "include files outside the root directory" enabled).
- Build command: the default (`next build`); Turborepo builds workspace dependencies.
- Env vars: set in the Vercel project (Neon `DATABASE_URL` comes from the Marketplace integration). Hobby plan only.
- Once the project is connected to the repo, pushes to `main` deploy production and other branches deploy previews. The build runs `pnpm --filter @arture/db migrate` against Neon when `DATABASE_URL` is a postgres url.

## Deploy and verify

Web (`apps/web`) goes to Vercel previews. Use the project the old app is linked to (`VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` in `.env`).

```bash
npx vercel@latest pull --yes --environment=preview --token "$VERCEL_TOKEN"
npx vercel@latest build --token "$VERCEL_TOKEN"
npx vercel@latest deploy --prebuilt --token "$VERCEL_TOKEN"    # never --prod unless the owner asks
```

- Without a token, use the Vercel MCP tools if your session has them: `list_deployments`, `get_deployment`, `get_runtime_logs`, `get_runtime_errors`, and `get_access_to_vercel_url` or `web_fetch_vercel_url` for protected previews.
- The Vercel project is still configured for the old Next app. Switch the root directory to `apps/web` as above. This only affects new deployments; production stays on the old build until the owner promotes.
- Workers (`apps/sync`, `apps/agent`) run locally with `wrangler dev` (Miniflare covers Durable Objects). Deploy only when the owner allows, on the free plan:

```bash
pnpm --filter @arture/sync exec wrangler deploy
pnpm --filter @arture/agent exec wrangler deploy
```

Until deployed, the web preview points at local or mock Worker origins via `SYNC_ORIGIN` and `AGENT_ORIGIN`.

Verification loop for every milestone:
1. `pnpm check` green.
2. Local e2e green.
3. Preview deploy.
4. Playwright smoke against the preview URL: no console errors, axe clean, key flows work.
5. Screenshots of changed screens in light and dark, compared against `docs/research/shots/` (landing) and onlook.com (app chrome) by a Sonnet subagent.
6. Lighthouse on the marketing routes.
7. Record the preview URL and results in the `docs/PROGRESS.md` log.

## Defaults already decided (PLAN section 19)

- Landing look: rxresu.me structure and craft, Graphite monochrome skin, Instrument Serif display words, Paper theme for the warm feel.
- Signal accent: the editor's selection blue.
- Domain: placeholder `arture.app`.
- Old data: migrate users, templates and assets only.
- Desktop: Tauri v2.
- Billing: decided in Phase 10.

## Reliability notes on the research

- Model prices and some platform limits came from memory and are marked "verify". Re-check them before budgeting.
- `@cloudflare/think` is 0.x. Pin it and wrap it.
- Versions were checked on 2026-12-05. Re-run `npm view` at install time.

## Owner to-dos

- Fill `VERCEL_TOKEN` in `.env` (and `AZURE_OPENAI_*` only if Azure is wanted).
- Rotate the Cloudinary, Pexels, Pixabay and Unsplash keys that were exposed through `NEXT_PUBLIC_` variables in the old app.
- Provide a Workers-scoped Cloudflare token when Worker deploys are wanted (free plan).
