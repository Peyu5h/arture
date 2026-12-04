---
name: fan-out
description: Split an Arture phase into parallel workstreams using git worktrees and launch workstream-builder agents with exact ownership, merge order and rebase rules. Also says when to use the sonnet helper agents instead. Use after the contracts exist (packages/schema, packages/ui tokens, API route types) and a phase has two or more independent items.
---
# fan-out

Precondition: the main session has committed the contracts (`packages/schema` types, zod, Op union, test vectors; `packages/ui` tokens; API route types) on `rebuild`. Without them, do the contract work serially first.

1. Choose workstreams from PLAN section 12 for the items in the current phase. Only parallelise items owned by different workstreams. Respect PLAN 11 dependencies (WS4 after WS3 commands, WS8 after WS3 renderer and WS2 primitives, WS5 after the schema contract with a fake engine host).
2. Write the ownership list per workstream (directories from PLAN 12). Root files (`package.json`, `pnpm-lock.yaml`, `turbo.json`, `biome.json`, `tsconfig.base.json`) belong to WS1 only. `packages/schema` after day one belongs to WS3, with test vectors in the same commit.
3. Create worktrees from an up-to-date `rebuild`:
   ```bash
   git switch rebuild && git pull --rebase
   git worktree add ../arture-ws-<name> -b ws/<name> rebuild
   cd ../arture-ws-<name> && pnpm install --frozen-lockfile
   ```
   Copy gitignored env files with the repo's env sync script (`pnpm env:sync`), never by hand, never printing values.
4. Launch one `workstream-builder` agent per workstream (background), each prompt containing:
   - workstream id and name, worktree absolute path, branch `ws/<name>`
   - the exact PROGRESS items to deliver and each item's `step -> verify:` line
   - owned directories, forbidden directories, and the contracts it may read
   - merge order position and what it may assume from earlier merges
   - "run `pnpm check`, commit with the owner's identity and one short subject, report changes and leftovers"
   - the reminder that tests never call live models
   Do not launch more builders than there are independent items; two to four at once is typical.
5. Meanwhile, use sonnet helpers for non-coding work, in parallel and in the main worktree or read-only: `researcher` (API, versions, licences for the next items), `eval-runner` (replay), `qa-walker` and `visual-reviewer` (screens already merged), `perf-auditor` (benchmarks after a merge), `code-reviewer` (each finished branch). Keep core coding (engine, sync, agent, UI) with builders or the main session. Helpers never edit code.
6. Merge order: WS1 platform first (root files), then WS3 engine and schema, then WS2 UI, WS4 sync, WS5 agent, WS7 content, WS8 editor, WS6 marketing last unless it only touches its own routes. Adjust to actual dependencies.
7. For each finished branch, in this order:
   - `code-reviewer` on `git diff rebuild...ws/<name>`; resolve P0 and P1.
   - In the worktree: `git fetch && git rebase rebuild`, `pnpm install --frozen-lockfile`, `pnpm check`. PROGRESS.md conflicts: keep both log lines and both ticks.
   - From the main checkout: `git switch rebuild && git merge --ff-only ws/<name>` then push. If fast-forward fails, rebase again; never force-push, never merge commits on `rebuild`.
   - Remove the worktree: `git worktree remove ../arture-ws-<name>` and delete the merged branch.
8. After all merges: run `pnpm check` and `pnpm test:e2e` on `rebuild`, then `verify-milestone` if a milestone was reached. Re-run any builder claim that matters before ticking.

Rules: rebase on `rebuild` at least daily; a builder that needs a change outside its ownership reports it and the main session routes it. Never two agents editing the same root file at once.
