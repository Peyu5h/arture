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
pnpm env:sync
pnpm dev
```

Requires Node 22 and pnpm 10.34.9. Secrets come from the root `.env` (private repo); `env:sync` copies them into gitignored per-app files.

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
| `pnpm test:e2e` | Playwright against `pnpm dev` |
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
