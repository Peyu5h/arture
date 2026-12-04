---
name: next-task
description: Pick and complete the next unchecked item in docs/PROGRESS.md for Arture. Use when starting a work slice, when told "continue", or after finishing an item. Covers phase order, dependency check, reading the PLAN section and research file, naming the verify check, building, checks, commit and PROGRESS update.
---
# next-task

Work loop from CLAUDE.md, made executable. One item per run.

1. Orient
   - `git branch --show-current` must be `rebuild` (or your `ws/<name>` worktree branch). Never `main`.
   - `git config user.name` must be "Piyush Bagul" and `core.hooksPath` `.githooks`; if not, run the commands in CLAUDE.md "Git".
   - `git pull --rebase` if a remote exists.
2. Pick
   - Open `docs/PROGRESS.md`. Take the first unchecked item in the lowest unfinished phase, unless PLAN section 11 dependencies say it is blocked (for example P2 exit needs P1 `applyOps`, `outline`, `lint`, `snapshot`; P4 needs P1 and P2; P3 needs only P0 tokens). If blocked, take the next unblocked item and note why in your reply.
   - Parallel-eligible items (different workstream owners in PLAN 12) go through the `fan-out` skill instead of being built serially.
3. Read
   - The PLAN section the item points to, and the research file it names in `docs/research/`. Read the "Decision changes" part of the PROGRESS log so you do not build against a reversed decision.
   - For each library you will touch, read docs for the installed version (`node_modules/<pkg>/docs`, types, or Context7). For version, licence or API questions beyond a quick lookup, delegate to the `researcher` agent. Do not code Cloudflare Agents/Think, AI SDK 7, Next.js 16, Tailwind 4, Better Auth or Yjs providers from memory.
4. State the check before building, in one line: `step -> verify: <command or observable result>`. If the item has no verifiable result, write one (a failing test first for bugs and logic).
5. Build the smallest slice that passes the check. Follow CLAUDE.md code rules (minimum code, zod at boundaries, engine single write path, no React-driven canvas, dependency direction in PLAN 5.2, files under 250 lines). Edit only directories the item's workstream owns.
6. Check
   - `pnpm check` (typecheck + biome + unit). Then the item's own verify command, plus `pnpm test:e2e` or `pnpm bench:engine` when the item touches UI flows or the engine.
   - UI item: delegate screenshots to `qa-walker` and critique to `visual-reviewer`. Engine or agent item: `code-reviewer` on the diff. Treat their output as claims and re-run the failing check yourself.
7. Commit and record
   - Tick the item in `docs/PROGRESS.md` and add one dated log line (what changed, files, follow-up). Same commit as the work.
   - If a PLAN decision proved wrong, write the reason under "Decision changes" in PROGRESS and update PLAN.md in the same commit.
   - `git commit -m "<area: what>"`: one lowercase subject, 2 to 6 words, no body, no trailers, no co-author, no AI mention, no emoji, no em dashes. Several small commits beat one big one.
   - Push to `rebuild` after green.
8. Report in under 8 lines: item, verify result, commit subjects, what is next.

Stop and ask the owner only for: production deploys, DNS or billing, missing Azure or Vercel secrets, or a PLAN contradiction you cannot resolve.
