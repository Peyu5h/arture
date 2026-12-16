# Arture

AI-native creative suite: design canvas first, then slides, docs, sheets, image/video, site builder. v2 replaced the old Next 15 + Fabric 5 + Mongo app and lives on `main` of `Peyu5h/arture` (public), deployed by the Vercel project `artureee` to arture.peyush.in. Start with `docs/HANDOFF.md` (setup, env, deploy, first tasks), then `docs/PLAN.md`, then `docs/PROGRESS.md` for where things stand. Research behind every decision is in `docs/research/` (index at the end of PLAN.md).

## Git (non-negotiable)

1. Work on branch `main` of `Peyu5h/arture` (v2 moved here from the private `arture-v2` repo on 2026-12-16). Never force-push, never rewrite pushed history. Push after every green unit of work; every push to `main` is a Vercel production deploy, so push only green work.
2. Every commit is authored and committed as the owner, never as Claude. Once per clone:
   ```bash
   git config user.name "Piyush Bagul"
   git config user.email "piyushvbagul916@gmail.com"
   git config core.hooksPath .githooks
   ```
3. Commit message = one subject line, 2 to 6 words, lowercase, `area: what`. Examples: `engine: op history`, `web: landing hero`, `api: presigned uploads`, `agent: apply_ops tool`. No body, no description, no trailers, no `Co-Authored-By`, no "Generated with", no mention of Claude or AI, no emoji, no em dashes. Use `git commit -m "<subject>"` only. The `.githooks/commit-msg` hook rejects anything else.
4. One logical change per commit. Commit early and often (every passing slice), not one giant commit per day.
5. This repo is public. Secrets never go in git: they live in the gitignored root `.env` and `.env.local` on each machine, in Vercel and in the Cloudflare Worker settings. `pnpm env:sync` copies them into each app's gitignored `.dev.vars` / `.env.local`. Never print them, never paste them into code, logs, docs, commits or any external request. No other secret files and no large binaries (>1 MB) outside `docs/research/shots` and test fixtures.
6. Deploys: preview deploys of `apps/web` to Vercel are allowed and expected for verification (section "Deploy and verify" in `docs/HANDOFF.md`), via the Vercel CLI (`vercel deploy --token $VERCEL_TOKEN`) or the Vercel MCP. Once the Vercel project is connected, pushes to `main` deploy production and other branches deploy previews. Manual production deploys (`--prod`), Cloudflare `wrangler deploy` to production, DNS and billing changes only when the owner asks.

## Working loop

1. Pick the next unchecked item in `docs/PROGRESS.md` (respect phase order and the dependency notes in PLAN.md section 11).
2. Read the PLAN section and the research file it points to. Check the installed library version's docs (Context7 or `node_modules/<pkg>/docs`) before writing code against any library. Do not code from memory for fast-moving APIs (Cloudflare Agents/Think, AI SDK 7, Next.js 16, Tailwind 4, Better Auth, Yjs providers).
3. Name the check before building: `step -> verify: command or observable result`.
4. Build the smallest slice that passes. Run `pnpm check` (typecheck + lint + unit) and the relevant e2e/visual check.
5. Commit, push, tick the item in `docs/PROGRESS.md` and add one dated line to its log (what changed, files, any follow-up). PROGRESS updates go in the same commit as the work.
6. If a decision in PLAN.md proves wrong, do not silently diverge: write the reason in the PROGRESS log under "Decision changes" and update PLAN.md in the same commit.

## Parallel work and subagents

- Split work by the workstreams in PLAN.md section 12. Each workstream owns its directories; do not edit another workstream's files except through the shared contracts in `packages/schema` and `packages/ui/tokens`.
- Use git worktrees (`isolation: worktree`) for parallel coding agents; rebase onto `main` before merging; root files (`package.json`, `pnpm-lock.yaml`, `turbo.json`, `biome.json`) are changed by one agent at a time.
- Use `model: sonnet` subagents for everything that is not core coding: research, reading docs, version checks, licence checks, QA walks with Playwright, screenshot and visual review against references, accessibility and performance audits, test fixture writing, code review. Keep the main session for engine, sync, agent and UI implementation.
- A subagent's output is a claim until verified. Re-run its check yourself before ticking an item.

## Code rules

1. Minimum code that does the job. No speculative abstractions, no config nobody asked for, no handling of impossible cases. If it could be a quarter the size with the same behaviour, make it so.
2. Comments only where the code cannot say it (a constraint, a non-obvious why). Lowercase, few words. No banners, no narration, no JSDoc on obvious functions, no emoji.
3. Files: prefer under 250 lines, hard cap 400 (generated code, SKILL.md and fixtures exempt). Folder owns a concern. No `utils.ts` / `helpers.ts` dumping grounds.
4. Named `export function`; no default exports except framework entrypoints that require them. Classes only for stateful runtime objects (renderer, Durable Objects, stores).
5. Types at every boundary: zod schemas for anything crossing network, storage, worker or model boundaries. `strict` TypeScript, no `any`, no `@ts-ignore`, no `ignoreBuildErrors`.
6. Results as `{ ok: true, ... } | { ok: false, error }` at boundaries; tool `execute` functions return errors the model can read instead of throwing.
7. Tests live in `tests/` beside each package's `src/`, mirroring its tree. Bugs start with a failing test or command.
8. Reuse order: existing module, then the library's documented approach for the installed version, then a new shape.
9. Never render the canvas through React state. The engine is plain TypeScript; React only draws chrome and subscribes with narrow selectors.
10. Every document write goes through `packages/engine` commands (one choke point). The agent never writes the document directly; it emits validated ops.

## UI rules (no AI slop)

Follow `docs/research/07-design-system.md`. Banned in product and marketing: purple or rainbow gradients, gradient text, glow, glassmorphism panels, emoji, icons inside coloured circles, three equal feature cards, meteors/sparkles/particles/aurora, bouncing dots, oversized rounded cards (radius above 12px in app chrome), drop shadows on panels, Lorem ipsum, fake logos or testimonials, generic stock illustrations. Monochrome first; colour only for meaning (selection, status, the one signal accent). Hairlines over shadows. 13px UI body, Geist, Lucide at 1.5 stroke. Every interaction has hover, active, focus-visible and disabled states. Every screen has designed empty, loading (skeleton, never a centered spinner for content) and error states.

## AI cost rules (free tiers first)

- Tests and CI never call a real model. Use the AI SDK mock model and recorded fixtures (`fixtures/ai/`).
- Live calls only through `pnpm ai:live <script>` with `AI_LIVE=1`, only the `router`/`worker` roles (nano/mini class), and a hard spend cap printed at the end. Target under 2 USD per working day. Never loop live calls, never run evals live more than once per change.
- Log tokens in/out/cached per step.
- Zero cost:
  - Free tiers first: Gemini and Groq keys for roles; the Vercel AI Gateway key (team budget 5 USD per month) is only the fallback.
  - Never enable paid Cloudflare products (Queues, Containers, paid R2, Workers Paid) and never raise budgets or plans.
  - Vercel Hobby, Cloudflare Workers Free (Durable Objects with SQLite), Neon free tier only. A test asserts the static prompt prefix (system + tool schemas + skill index) stays under its ceiling.

## Checks

```bash
pnpm install --frozen-lockfile
pnpm env:sync         # copy keys from the gitignored root .env and .env.local into per-app files
pnpm check            # biome + dependency rules + typecheck + unit tests (all packages)
pnpm lint && pnpm typecheck && pnpm test
pnpm --filter @arture/web build
pnpm test:e2e         # playwright, needs pnpm dev running
pnpm bench:engine     # render and op benchmarks, must stay within budgets in PLAN.md section 15
```

## Never

1. Never commit as anyone but the owner, never add co-author or AI attribution, never write commit bodies.
2. Never deploy to production unasked, never change DNS/billing, never rotate or print secrets.
3. Never reintroduce: Fabric.js, Prisma, MongoDB, Pusher, `@imgly/background-removal` (AGPL), GPL/AGPL libraries, tldraw (commercial key), Remotion in the client, whole-document JSON snapshots for undo or autosave, base64 images inside documents.
4. Never copy code from the owner's employer projects; only the patterns written up in `docs/research/02-agent-patterns-from-local-repos.md`.
5. Never store or proxy a user's consumer AI subscription token (Claude Pro/Max, ChatGPT, Gemini login). BYO is API keys, OpenRouter OAuth, our MCP server, or a local CLI the user runs themselves (desktop).
