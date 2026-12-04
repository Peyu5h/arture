---
name: diagnose
description: Bug-fixing loop for Arture. Reproduce with a failing test or command first, rank 3 to 5 hypotheses, instrument one variable at a time with tagged logs, fix at the seam, remove instrumentation, record the cause in the PROGRESS log. Use for any bug, flaky test, regression or unexplained behaviour.
---
# diagnose

Do not edit production code until step 1 is done.

1. Reproduce
   - Write the smallest failing signal: a Vitest test in the owning package's `tests/` (mirroring `src/`), a Playwright test, or a single shell command with its exact output. For engine bugs prefer a golden vector (input doc plus ops gives expected doc).
   - Run it and confirm it fails for the stated reason. If it is flaky, run it 10 times and record the failure rate. If you cannot reproduce, say so and gather more data; do not guess a fix.
   - For UI-only symptoms, ask `qa-walker` for a repro walk with console and network evidence, then convert it to a test.
2. Hypotheses: write 3 to 5, ranked by likelihood and cost to check, each with the single observation that would confirm or kill it. Include at least one about boundaries (zod parse, Yjs origin, DO hibernation, worker or main thread, Next.js server or client component split, env var missing).
3. Instrument one variable at a time
   - Add tagged logs, for example `console.debug('[dx:h1] nodeCount', n)`, one hypothesis per tag. Change one thing per run, run the repro, write down the result.
   - Never log secrets, tokens, `.env` values, headers or document content beyond ids.
   - For library behaviour you are unsure of, read the installed version's source or docs (or ask `researcher`) rather than trusting memory.
4. Fix at the seam: the place where the wrong value first appears or the contract is broken (schema, command, op validator, boundary), not where it finally shows. Keep the fix minimal. Respect invariants: engine single write path, no React-driven canvas, dependency direction (PLAN 5.2).
5. Verify: the failing test now passes; `pnpm check` green; the original symptom gone in the real app (use `qa-walker` if UI). Keep the new test as the regression guard.
6. Clean up: remove every `[dx:` log (`grep -rn "\[dx:" apps packages` must be empty). Revert any temporary skips or timeouts.
7. Record: add a dated line to the `docs/PROGRESS.md` log: symptom, root cause, fix location, test name. If the cause shows a PLAN decision was wrong, also write it under "Decision changes" and update PLAN.md in the same commit.
8. Commit test and fix together: `git commit -m "<area: fix what>"`, one lowercase subject of 2 to 6 words, no body, no trailers.

If three hypotheses in a row are wrong, stop adding logs, re-read the repro and the code path end to end, and ask `code-reviewer` for a second look at the diff range where it last worked (`git log` and `git bisect` with the failing test as the oracle).
