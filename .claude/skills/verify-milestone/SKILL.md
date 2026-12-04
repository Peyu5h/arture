---
name: verify-milestone
description: Full verification loop for an Arture milestone or UI-affecting change, from docs/HANDOFF.md "Deploy and verify": pnpm check, e2e, Vercel preview deploy, Playwright smoke on the preview, screenshots and visual review, Lighthouse, results logged in PROGRESS. Use before ticking a milestone (M1 to M8) or any deploy-worthy item.
---
# verify-milestone

Run in order. Stop at the first red step, fix it (or hand a coding fix to the right workstream), and restart from that step.

1. Static and unit: `pnpm install --frozen-lockfile && pnpm check`. Must be green.
2. Local e2e: start `pnpm dev` in the background, wait for the URL, run `pnpm test:e2e`. For engine milestones also `pnpm bench:engine` and compare with PLAN 15. Stop the dev server after.
3. AI replay: `pnpm eval` in replay mode only (delegate to `eval-runner`; never live unless the owner asked).
4. Preview deploy of `apps/web` (never `--prod`):
   ```bash
   npx vercel@latest pull --yes --environment=preview --token "$VERCEL_TOKEN"
   npx vercel@latest build --token "$VERCEL_TOKEN"
   npx vercel@latest deploy --prebuilt --token "$VERCEL_TOKEN"
   ```
   - The last command prints the preview URL; keep it. Never echo the token or any `.env` value.
   - If `$VERCEL_TOKEN` is empty, use the Vercel MCP: `list_deployments`, `get_deployment`, `get_runtime_logs`, `get_runtime_errors`. A git push may already have created a preview; look it up with `list_deployments`.
   - Protected preview returning 401 or 403: use `get_access_to_vercel_url` or `web_fetch_vercel_url`, or the vercel access-protected-vercel-deployment skill.
   - Project root directory must be `apps/web` (Next.js 16 App Router). Worker APIs run locally or are mocked behind the public API origin flag until the owner supplies a Workers token.
5. Smoke on the preview URL: delegate to `qa-walker` with the preview URL, the milestone's key flows, light, dark and mobile, and axe. Pass criteria: zero console errors, axe clean (no serious or critical), flows complete. Output lands in `test-results/qa/<date>/`.
6. Visual review: give the screenshot paths to `visual-reviewer` (landing vs `docs/research/shots/`; app chrome vs onlook.com and linear.app; plus `docs/research/07-design-system.md` and the anti-slop list). Resolve every P0 and P1.
7. Performance: delegate to `perf-auditor` with the preview URL for Lighthouse on marketing routes, bundle sizes and boot trace against PLAN 15. Any BUDGET MISS blocks the milestone.
8. Code review: `code-reviewer` on `git diff <last-milestone-tag-or-commit>...HEAD` for the invariants in CLAUDE.md and PLAN 5.2.
9. Re-run yourself the commands behind any failing or surprising subagent claim before accepting or dismissing it.
10. Record in `docs/PROGRESS.md` log, one dated line: milestone, preview URL, `pnpm check` and e2e results, Lighthouse scores (mobile LCP, CLS, INP, first-load JS), axe result, bench numbers, open P2 issues. Tick the milestone only if every step passed. Commit with `git commit -m "docs: verify <milestone>"` style (2 to 6 words, lowercase, no body).

Rules: production deploys, DNS and billing only when the owner asks. No live AI calls in this loop. Subagent output is a claim until re-checked.
