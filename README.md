# Arture

AI-native creative suite. A design canvas first, then slides, docs, sheets, image and video, and a site builder.
An agent edits documents through validated ops; every AI run is one undo step.

## Stack

- Web and API: Next.js 16 App Router on Vercel Hobby; Hono in a route handler; Better Auth
- Engine: plain TypeScript over Yjs, Canvas2D renderer, outside React
- Sync and agent: Cloudflare Workers Free (Durable Objects with SQLite), y-partyserver, Agents SDK
- Data: Drizzle on Neon free Postgres (PGlite locally)
- AI: Gemini and Groq free tiers first, Vercel AI Gateway as capped fallback
- Tooling: pnpm, Turborepo, Biome, strict TypeScript, Vitest, Playwright

Hosting is zero cost by design.

## Layout

```
apps/web       Next.js: UI, API, auth
apps/sync      Worker: DocRoom Durable Object
apps/agent     Worker: chat agent
packages/schema   document types, zod, ops
packages/engine   doc store, commands, renderer, history
packages/ui       tokens, themes, primitives
packages/db       Drizzle schema and queries
docs/          plan, progress, handoff, research
```

## Quick start

```bash
pnpm i
pnpm env:sync     # root .env -> apps/web/.env.local, apps/*/.dev.vars
pnpm dev
```

| App | URL | Try |
|---|---|---|
| web | http://localhost:3000 | `/app` dashboard, `/app/_design` component gallery, `/sign-in` |
| sync | http://localhost:8787 | `pnpm --filter @arture/sync smoke` (two clients converge) |
| agent | http://localhost:8788 | `pnpm --filter @arture/agent smoke` (one chat turn on the mock model) |

Requires Node 22 and pnpm 10.34.9. Secrets come from the root `.env` (private repo); `env:sync` copies them into gitignored per-app files. The `*.example` files beside each app list the names each one reads. Without `DATABASE_URL` the web app uses PGlite (in memory, or in `PGLITE_DIR`). The agent uses a mock model unless `AI_LIVE=1`.

End-to-end tests build and start the web app themselves:

```bash
pnpm --filter @arture/web build
pnpm test:e2e      # set PW_CHROMIUM_PATH to use a preinstalled Chromium
```

## Scripts

| Script | What it does |
|---|---|
| `pnpm dev` | run all apps locally |
| `pnpm build` | build everything |
| `pnpm lint` | Biome check |
| `pnpm format` | Biome write |
| `pnpm typecheck` | TypeScript across packages |
| `pnpm test` | unit tests |
| `pnpm check` | lint, dependency rules, typecheck, tests |
| `pnpm test:e2e` | Playwright against the built web app |
| `pnpm bench:engine` | engine perf budgets |
| `pnpm env:sync` | copy env keys into per-app files |
| `pnpm db:generate` | generate Drizzle migrations |

## Docs

- [Handoff](docs/HANDOFF.md): setup, deploy, rules of the road
- [Plan](docs/PLAN.md): product, architecture, phases
- [Progress](docs/PROGRESS.md): task queue and decision log
- [Research](docs/research/): reports behind each decision
- [Legacy salvage](docs/legacy-salvage.md): what was kept from the old app
- [CLAUDE.md](CLAUDE.md): working rules
