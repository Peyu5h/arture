# Handoff to the cloud agent

Written 2026-12-05. You are rebuilding Arture from scratch into an AI-native creative suite. Everything you need is in this repo.

## State right now

- `main` holds the old Next 15 + Fabric 5 + Mongo app (do not fix it; it is being replaced) plus the new docs. Nothing of v2 is built yet.
- Research is done: 11 reports in `docs/research/` plus reference screenshots of rxresu.me in `docs/research/shots/` (desktop full page, hero, two scenes, mobile).
- The plan is `docs/PLAN.md`. The task queue is `docs/PROGRESS.md`. The rules are `CLAUDE.md`.

## First 30 minutes

```bash
git config user.name "Piyush Bagul"
git config user.email "$(git log --author='Piyush Bagul' -1 --format=%ae main)"
git config core.hooksPath .githooks
git switch rebuild || git switch -c rebuild
```
1. Read `CLAUDE.md` fully. The commit rules are enforced by `.githooks/commit-msg`: owner as author and committer, one subject line of 2 to 6 words, no body, no co-author, no AI mention. `.claude/settings.json` turns off attribution.
2. Read `docs/PLAN.md` sections 0 to 12, then skim the research file for whatever you start.
3. Start Phase 0 in `docs/PROGRESS.md`. Write the contracts first (`packages/schema`, `packages/ui` tokens). Then fan out per PLAN section 12, using worktrees for coding and Sonnet subagents for research, QA, audits and review.

## Secrets and env

- The root `.env` is committed on purpose (private repo). Never print values or copy them anywhere except gitignored per-app files.
- Add `pnpm env:sync` in Phase 0. It writes the needed keys into `apps/api/.dev.vars`, `apps/agent/.dev.vars` and `apps/web/.env.local`.
- Present: Gemini (4 keys), OpenRouter (3), Groq, Cloudflare account id and AI token, Google OAuth, Unsplash, Pexels and Pixabay, Cloudinary (old assets only), and the generated `WS_TICKET_SECRET` and `BYOK_ENCRYPTION_KEY`. Pinecone and Pusher are present but unused in v2.
- Empty until the owner fills them: the Azure OpenAI keys and `VERCEL_TOKEN`.
- Model roles in `.env` default to cheap OpenRouter and Gemini flash-lite class models until Azure is set. AI spend rules are in `CLAUDE.md`:
  - mocks in tests
  - `AI_LIVE=1` for live runs
  - a cap of 0.50 USD per command and 2 USD per day

## Deploy and verify

Web (`apps/web`) goes to Vercel previews. Use the project the old app is linked to (`VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` in `.env`).

```bash
npx vercel@latest pull --yes --environment=preview --token "$VERCEL_TOKEN"
npx vercel@latest build --token "$VERCEL_TOKEN"
npx vercel@latest deploy --prebuilt --token "$VERCEL_TOKEN"    # never --prod unless the owner asks
```

- Without a token, use the Vercel MCP tools if your session has them: `list_deployments`, `get_deployment`, `get_runtime_logs`, `get_runtime_errors`, and `get_access_to_vercel_url` or `web_fetch_vercel_url` for protected previews.
- The Vercel project is still configured for the old Next app. When `apps/web` exists, set the root directory to `apps/web` and use the build settings from the TanStack Start Vercel hosting guide for the installed version. This only affects new deployments; production stays on the old build until the owner promotes.
- Workers (`apps/api`, `apps/agent`) run locally with `wrangler dev` (Miniflare covers DO, R2 and KV). Deploy them to Cloudflare only with a Workers-scoped token from the owner. Until then the web preview points at local or mock APIs, behind a `VITE_PUBLIC_API_ORIGIN` flag.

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

- Fill `AZURE_OPENAI_*` and `VERCEL_TOKEN` in `.env`.
- Rotate the Cloudinary, Pexels, Pixabay and Unsplash keys that were exposed through `NEXT_PUBLIC_` variables in the old app.
- Provide a Workers-scoped Cloudflare token when Worker previews are wanted.
