# 11 - Platform stack re-evaluation (2026-12)

Versions below verified with `npm view <pkg> version` on 2026-12-05. Claims about platform behavior (WebKitGTK WebGPU status, pricing, Vercel/Cloudflare limits) come from prior knowledge, NOT re-verified this session. They are marked (verify). Web/Context7 doc lookups were not run.

Assumption: few real users today, so Mongo data is disposable or trivially re-importable. Everything below optimizes for a clean cut-over, not a live migration.

## 0. Verified versions (npm latest)

| Pkg | Ver | Pkg | Ver |
|---|---|---|---|
| next | 16.5.0 | react | 19.3.1 |
| vite | 8.4.1 | @tanstack/react-start | 1.170.0 |
| @tanstack/react-router | 1.170.46 | react-router | 8.5.3 |
| hono | 4.13.23 | drizzle-orm | 0.45.4 (1.0.0-beta.22 on @beta) |
| drizzle-kit | 0.31.11 | @prisma/client | 7.10.1 (prisma 8.0.0-rc on next) |
| better-auth | 1.7.29 | @better-auth/passkey | 1.7.29 |
| agents (CF Agents SDK) | 0.35.0 | partyserver | 0.5.10 |
| y-partyserver | 2.2.0 | yjs | 13.6.33 |
| @opennextjs/cloudflare | 1.20.20 | wrangler | 4.171.0 |
| @cloudflare/vite-plugin | 1.72.1 | @tauri-apps/cli | 2.13.0 |
| electron | 45.6.1 | electrobun | 2.0.8 |
| turbo | 2.11.13 | typescript | 7.0.2 (native, tsgo lineage) |
| @biomejs/biome | 2.6.10 | oxlint | 1.96.0 |
| vitest | 5.1.2 | @playwright/test | 1.65.2 |
| @tanstack/react-query | 5.108.4 | tailwindcss | 4.3.5 |
| ai (Vercel AI SDK) | 7.1.0 | @ai-sdk/react | 4.0.195 |
| zod | 4.6.7 | babel-plugin-react-compiler | 1.0.0 |
| stripe | 23.2.0 | @polar-sh/sdk | 1.5.0 |
| resend | 6.41.0 | posthog-js | 1.457.10 |
| @sentry/cloudflare | 11.23.0 | @neondatabase/serverless | 1.2.2 |
| postgres (porsager) | 4.2.0 | @upstash/redis | 1.41.1 |
| @liveblocks/client | 3.25.2 | pusher | 5.3.4 |
| @electric-sql/pglite | 0.6.1 | bun | 1.3.14 (local) |

## 1. Core diagnosis

The pain (slow loads, glitches) is mostly architectural, not framework: (a) whole-canvas JSON blobs round-tripped through a serverless catch-all route to Mongo; (b) editor shell is server-rendered/hydrated though it is 100% client; (c) no persistent realtime/agent state. Changing framework alone fixes ~20%. The big wins: split marketing from editor, local-first doc model (CRDT/ops log + snapshots), edge-near data, and stateful per-document Durable Objects.

## 2. Decision table

| # | Area | Choice | Alternative(s) | Why |
|---|---|---|---|---|
| 1 | Editor/dashboard app | **Vite 8 SPA + TanStack Router** (static bundle, also the desktop frontend) | Next 16, TanStack Start, RR v8 | Editor is client-heavy; SPA shell cached forever on CDN = instant boot, same bundle runs in Tauri. No SSR tax, no hydration glitches. |
| 1 | Marketing site | **Astro or Next 16 static/PPR in `apps/web`** (SSG, near-zero JS) | TanStack Start prerender | LCP/SEO need static HTML. Pick Astro 5/6 if pure content (least JS); keep Next 16 only if reusing many React sections. Recommend Next 16 static export + Cache Components only for marketing if team wants one React toolchain. |
| 1 | API | **Hono on Cloudflare Workers** (own `apps/api`), typed RPC client (`hono/client`) | Hono in Next catch-all (current) | Remove cold catch-all; Workers have ~0 cold start, run next to DO/R2/Hyperdrive. |
| 2 | Hosting | **Cloudflare** for everything (Workers + static assets, DO, R2, Hyperdrive, Queues, KV, Images) | Vercel (web) + CF (agent) | Single bill, R2 zero egress, DOs for realtime+agent are CF-only. Vercel keeps best-in-class Next DX but splits infra and has no DOs; Fluid compute is good but per-GB-hr + egress adds up for media-heavy suite. Edge runtime is deprecated on Vercel (Node/Fluid is the path) so "edge" argument for Vercel is gone. |
| 3 | DB | **Postgres (Neon) + Drizzle** via Hyperdrive | Supabase PG, PlanetScale PG, Prisma 7, Mongo | Relational fits users/workspaces/projects/billing; JSONB for flexible bits; pgvector for search. Drizzle is thin, edge-safe, no engine binary. Prisma 7 (Rust-free) is viable but heavier typegen and weaker Workers story; Mongo stays only if documents-as-blobs stay, which we are abandoning. |
| 3 | Doc storage | **CRDT/op updates in DO SQLite (hot) + snapshots in R2 (cold) + metadata row in PG** | JSONB blob in PG; bytea | Hot path never touches PG. PG holds pointer + small metadata; R2 holds snapshot binaries. bytea only for < ~1 MB snapshots if you want one-store simplicity. |
| 3 | Cache | **TanStack Query + persisted IDB cache; HTTP cache headers; CF KV for read-mostly (templates, flags); Cache API for public GETs** | Upstash Redis | Upstash only if you need atomic counters/rate limits outside DOs; DOs already do rate limit + counters. Skip Redis initially. |
| 4 | Auth | **Better Auth 1.7** (self-hosted, D1/PG adapter) with org, passkey, anonymous, magic link, Google/GitHub | Clerk 7, WorkOS | Free, owns data, plugin set covers everything asked, runs on Workers. Clerk = fastest to ship + prebuilt UI but per-MAU cost and extra network hop; WorkOS only if enterprise SSO/SCIM becomes a sales need. |
| 5 | Realtime | **Durable Objects + y-partyserver (Yjs)** | Liveblocks, Pusher | One DO per document: authoritative state, WebSocket hibernation (cheap idle), same runtime as agent. Liveblocks buys speed to market but per-MAU pricing and no control over the agent coupling. **Remove Pusher.** |
| 5 | AI agent | **Cloudflare Agents SDK (`agents`) + Vercel AI SDK 7 for model calls** | Self-hosted Node agent | Agent = DO with SQLite, WebSocket streaming, scheduling, MCP. 0.x version: pin and wrap behind `packages/agent` interface. |
| 6 | Media | **R2 + presigned PUT (multipart for video) + Cloudflare Images transforms** | Cloudinary, next/image | Zero egress, one vendor. Cloudinary cost grows with transforms/bandwidth; keep only if you rely on its video/AI add-ons. |
| 7 | Desktop | **Tauri v2** phase 2, load same SPA; **Electron** fallback if WebGPU/WebCodecs gaps bite on Linux | Electrobun 2 | ~5-10 MB vs ~100+ MB. Risk is system webviews (see sec. 8). |
| 8 | Billing | **Stripe** (Billing + Meters for AI credits) | Polar, Lemon Squeezy | Polar/LS are Merchant-of-Record (handle VAT, simpler for solo dev; Polar has usage-based events). Choose MoR (Polar) if you want zero tax ops; Stripe if you want full control + Stripe Tax. Default: Polar for launch, abstract behind `packages/billing`. |
| 8 | Analytics/Errors/Email | PostHog (analytics+flags+replay), Sentry (`@sentry/cloudflare`), Resend (+ React Email) | - | Standard; all Workers-compatible via fetch. |
| 9 | Pkg manager/monorepo | **pnpm workspaces + Turborepo** (bun as script runner/test-free) | bun workspaces | pnpm strictness + best tool compat (Tauri, wrangler, Vite). Bun 1.3 installs fine, but native-addon/lockfile edge cases in CI; acceptable swap later. |
| 9 | Lint/format | **Biome 2** (format+lint) + oxlint optional for type-aware later | ESLint+Prettier | 10-30x faster, one config. Keep ESLint only for react-compiler/hooks rules if Biome lacks coverage. |
| 9 | Types/tests | **TypeScript 7.0.2 (native)**; Vitest 5 + Playwright 1.65 | tsc 5.x | 7.x is stable per npm; ~10x faster typecheck. Keep `tsc` fallback if a plugin (e.g. ts-plugin) breaks. |

## 3. Framework verdict (1)

- **Next 16** (Cache Components/PPR, React Compiler stable, Turbopack default) is excellent for marketing + dashboard but: heavy runtime, OpenNext-on-Workers adds a translation layer (cold-start + feature lag), desktop needs a separate static export, and server-component mental model buys little inside a canvas editor.
- **TanStack Start 1.170** is good (type-safe, Vite, native CF plugin) but its SSR value is wasted on the editor; fine for dashboard if SSR wanted. Younger ecosystem; acceptable.
- **React Router v8** (Remix merged): solid, framework mode works on Workers; lacks TanStack Router's typed search params, which matter for editor deep links.
- **Vite SPA + TanStack Router**: smallest, fastest boot, trivially wrapped by Tauri. Recommended for editor+dashboard. Prefetch on hover via router `preload="intent"` + Query `prefetchQuery`.
- **Marketing**: separate static app (Astro preferred; Next 16 acceptable). Deployed as CF static assets: TTFB ~20-50 ms from edge cache, LCP < 1.2 s.
- Split by subdomain: `arture.app` (marketing), `app.arture.app` (SPA), `api.arture.app` (Worker). Cookies on `.arture.app`.

## 4. Hosting verdict (2)

- Cloudflare: Workers (CPU-time billing, I/O wait free), static assets free/unlimited requests, DO with SQLite storage + WS hibernation, R2 $0 egress, Hyperdrive (pooling + query cache) to Neon, Queues for exports/video jobs, Images for transforms, Browser Rendering/Containers for server-side render (verify availability/pricing). 
- Vercel only wins if staying on Next with heavy RSC/ISR; then Fluid compute (Node; edge deprecated) is the right mode. Keep Vercel for a Next marketing site if desired (free hobby tier) but that fragments ops; prefer one platform.
- Latency note: Worker-to-Neon over Hyperdrive ~ single-digit ms if Neon region matches smart placement; otherwise 50-100 ms RTT per query. Mitigate: batch queries, Smart Placement, one region PG, read-through KV/Cache for public data.
- Rough cost at small scale: Workers Paid $5/mo base + R2 storage ($0.015/GB) + Neon free/launch; expect < $30/mo until real traffic (verify).

## 5. Database (3)

Why leave Mongo: whole-canvas blobs make every save O(doc), no partial reads, no relations for billing/orgs, and Prisma-on-Mongo lacks transactions/joins parity. Postgres + Drizzle gives joins, constraints, RLS-optional, pgvector, and cheaper edge access.

Provider: **Neon** (serverless driver + Hyperdrive; branching for previews). Supabase if you want bundled storage/auth (we don't). PlanetScale PG if you need very high IOPS later. PGlite (0.6) for local tests and optionally in-desktop DB.

Doc model: canvas = Yjs doc (or per-object LWW map). Updates appended to DO SQLite; DO compacts to a snapshot every N updates/30 s idle and writes to R2 (`snapshots/{docId}/{rev}.bin`), recording row in `document_snapshots`. Cold open: client fetches latest snapshot from R2 via CDN + connects to DO WS for tail. JSONB only for small, queryable metadata (page list, settings) not the scene graph.

### Drizzle schema sketch

```ts
import { pgTable, text, timestamp, uuid, jsonb, integer, bigint, index, uniqueIndex, vector, pgEnum, primaryKey } from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const ts = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const docKind = pgEnum("doc_kind", ["design","slides","doc","sheet","video","site"]);
export const role = pgEnum("role", ["owner","admin","editor","viewer"]);

// Better Auth owns user/session/account/verification/passkey tables (generated); app tables reference user.id (text)
export const workspaces = pgTable("workspaces", {
  id: id(), name: text().notNull(), slug: text().notNull(),
  plan: text().notNull().default("free"), stripeCustomerId: text("stripe_customer_id"),
  createdAt: ts(),
}, t => [uniqueIndex("ws_slug").on(t.slug)]);

export const members = pgTable("members", {
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(), role: role().notNull().default("editor"),
}, t => [primaryKey({ columns: [t.workspaceId, t.userId] }), index("mem_user").on(t.userId)]);

export const projects = pgTable("projects", {
  id: id(), workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  name: text().notNull(), thumbKey: text("thumb_key"), archivedAt: timestamp("archived_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(), createdAt: ts(),
}, t => [index("proj_ws_upd").on(t.workspaceId, t.updatedAt.desc())]);

export const documents = pgTable("documents", {
  id: id(), projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  kind: docKind().notNull(), title: text().notNull(), meta: jsonb().$type<Record<string, unknown>>().default({}),
  headRev: bigint("head_rev", { mode: "number" }).notNull().default(0), createdAt: ts(),
}, t => [index("doc_proj").on(t.projectId)]);

export const documentSnapshots = pgTable("document_snapshots", {
  id: id(), documentId: uuid("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  rev: bigint({ mode: "number" }).notNull(), r2Key: text("r2_key").notNull(), bytes: integer().notNull(),
  kind: text().notNull().default("auto"), // auto | manual (named version) | export
  createdBy: text("created_by"), createdAt: ts(),
}, t => [uniqueIndex("snap_doc_rev").on(t.documentId, t.rev)]);

export const assets = pgTable("assets", {
  id: id(), workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  r2Key: text("r2_key").notNull(), mime: text().notNull(), bytes: bigint({ mode: "number" }).notNull(),
  width: integer(), height: integer(), sha256: text().notNull(),
  embedding: vector("embedding", { dimensions: 768 }), createdAt: ts(),
}, t => [index("asset_ws").on(t.workspaceId, t.createdAt.desc()), uniqueIndex("asset_ws_hash").on(t.workspaceId, t.sha256),
  index("asset_emb").using("hnsw", t.embedding.op("vector_cosine_ops"))]);

export const templates = pgTable("templates", {
  id: id(), kind: docKind().notNull(), title: text().notNull(), tags: text().array().notNull().default([]),
  snapshotKey: text("snapshot_key").notNull(), thumbKey: text("thumb_key").notNull(),
  published: integer().notNull().default(0), embedding: vector("embedding", { dimensions: 768 }),
}, t => [index("tpl_emb").using("hnsw", t.embedding.op("vector_cosine_ops")), index("tpl_kind").on(t.kind, t.published)]);

export const agentThreads = pgTable("agent_threads", {
  id: id(), documentId: uuid("document_id").references(() => documents.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(), title: text(), doId: text("do_id"), // live state in Agent DO; PG = index/audit
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("thr_user").on(t.userId, t.updatedAt.desc())]);

export const usage = pgTable("usage", { // append-only ledger; credits = sum(delta)
  id: id(), workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id),
  kind: text().notNull(), model: text(), tokensIn: integer("tokens_in"), tokensOut: integer("tokens_out"),
  delta: integer().notNull(), ref: text(), createdAt: ts(),
}, t => [index("usage_ws_time").on(t.workspaceId, t.createdAt.desc()), uniqueIndex("usage_ref").on(t.ref)]);
```

Notes: authorization = `members` join in every query (or Postgres RLS with `SET LOCAL app.user_id`). Usage idempotency via unique `ref`. Cache `projects` list per workspace in TanStack Query (persisted) and invalidate via WS push from the workspace DO. HNSW needs pgvector >= 0.5 (Neon supports). Use embeddings via Workers AI or provider API on Queue.

## 6. Auth & security (4)

Better Auth 1.7 plugins: `organization`, `@better-auth/passkey`, `anonymous` (guest, link on signup), `magicLink`, social Google/GitHub, `rateLimit` (storage: secondary store/DO, not memory on Workers), `session.cookieCache` (signed cookie, 5 min) to skip DB per request.

Session validation in Workers/DOs: API Worker calls `auth.api.getSession` (cookie cache = no DB hit). For WebSockets to DOs: Worker authenticates the upgrade request, checks membership, then forwards to DO with a short-lived signed header (HMAC, 30 s) or DO-verified JWT; DO never trusts client-supplied user ids. Re-check on hibernation wake via stored session id + expiry.

Security checklist
- [ ] Cookies: `__Secure-`/`__Host-` prefix where possible, HttpOnly, Secure, SameSite=Lax; domain-scoped to `.arture.app` only if SPA/API split requires.
- [ ] CSRF: SameSite=Lax + Origin/Sec-Fetch-Site check on all mutating routes (Hono `csrf()`), CORS allowlist exact origins, `credentials: include` only for app origin; WS upgrade checks `Origin`.
- [ ] CSP: nonce/hash based, `default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, `img-src 'self' data: blob: cdn`, `connect-src` api + wss; `frame-ancestors 'none'` (except embed route); report-to Sentry. Plus HSTS preload, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, COOP/COEP only if SharedArrayBuffer needed (breaks third-party embeds; avoid unless required).
- [ ] Rate limiting: Better Auth limiter on auth endpoints (strict on sign-in/magic link/OTP); CF WAF rate rules + per-user DO limiter on AI/upload/export; per-workspace credit check before model calls.
- [ ] Uploads: presigned PUT scoped to key `ws/{id}/{uuid}`, content-length-range + content-type bound, size caps, post-upload Queue job verifies magic bytes, re-encodes images (strips EXIF/scripts), blocks SVG-with-script (sanitize or rasterize), AV scan optional; serve user content from separate cookieless domain (`cdn.`/`usercontent`).
- [ ] SSRF-safe image proxy: https only, resolve DNS and reject private/link-local/metadata IPs (Workers: use `fetch` with CF's no-internal-network guarantee but still deny non-public hosts), no redirects off-allowlist (cap 3, revalidate each hop), 10 MB cap, 5 s timeout, content-type allowlist, return with `Content-Disposition`/`nosniff`; prefer Cloudflare Images `fetch` from allowlisted origins.
- [ ] Secrets: Wrangler secrets/Secrets Store, never in `vars`; per-env; rotate Better Auth secret via multi-secret support; GitHub OIDC for CI deploy (no long-lived tokens); `gitleaks` pre-commit/CI.
- [ ] Authorization: every query scoped by `workspace_id` via `members`; DO checks role per message (viewer cannot write updates).
- [ ] AI: tool-call allowlist, prompt-injection boundaries for imported content, per-thread spend caps, log tool calls.
- [ ] Supply chain: pnpm `--frozen-lockfile`, `minimumReleaseAge`, Dependabot/Renovate, `npm audit` in CI.
- [ ] Backups: Neon PITR; R2 versioning/lifecycle for snapshots; DO SQLite PITR.

## 7. Realtime (5)

DO per document (`idFromName(docId)`), `y-partyserver` `YServer` for Yjs sync + awareness, `onLoad`/`onSave` hooks to R2 snapshot, WebSocket Hibernation API so idle docs cost ~0. A per-workspace DO (or per-user) pushes lightweight invalidations (project list changed, thumbnails ready) replacing Pusher. Agent DO (`agents` SDK) connects to the document DO as a peer client so agent edits are normal CRDT updates (undoable, attributed, merge-safe). Liveblocks: faster to bootstrap, but per-MAU cost and a second vendor between you and the agent; reconsider only if team capacity is the blocker. Pusher: delete.

Sheets/video may need ordered op logs rather than Yjs (formula graphs, timeline): keep the DO abstraction `DocSync` with Yjs as default.

## 8. Storage, media, desktop

Storage: R2 buckets `assets`, `snapshots`, `exports`, `fonts`. Presigned PUT via aws4fetch from the Worker; multipart for >100 MB. Public assets via custom-domain R2 with CF CDN cache (immutable, content-hash keys). Thumbnails: generated client-side on save (canvas `toBlob` WebP 480 px) then PUT; server fallback via Images binding. Transforms: `/cdn-cgi/image/width=...,format=auto` (Cloudflare Images; per-unique-transform pricing, verify) or the Images binding in Workers. Fonts: self-host subsetted WOFF2 on R2/static assets, `font-display: swap`, preload only 1-2 UI fonts; user/Google fonts lazy-loaded in editor on demand with unicode-range subsets.

Desktop: Tauri v2 (2.13). Pros: ~10 MB, Rust core, fs/dialog/updater/deep-link plugins, sidecar spawn of local CLIs (ACP over stdio via `tauri-plugin-shell` or Rust `Command`), Ollama over localhost HTTP. Cons/risks (verify): system webviews differ. macOS WKWebView: WebGPU on recent macOS (Safari 26 era), WebCodecs available. Windows WebView2 (Chromium): full WebGPU/WebCodecs. Linux WebKitGTK: WebGPU and WebCodecs are the weak spot (partial/flagged), so canvas on WebGL2 with a WebGPU feature-detect fallback, and video export via ffmpeg sidecar instead of WebCodecs. Electron 45 ships Chromium: uniform WebGPU/WebCodecs, ~100-150 MB, easier native module use. Electrobun 2: Bun + system webview (or bundled CEF); promising but young, less signing/update tooling.
Recommendation: build SPA now, add Tauri in phase 3. Gate: run a WebGPU/WebCodecs capability matrix on the three webviews; if Linux or macOS-minimum gaps hurt the engine, ship Electron for those or bundle CEF. Auto-update: Tauri updater (signed minisign manifest on R2/GitHub Releases). Signing: Apple Developer ID + notarization, Windows Azure Trusted Signing/EV, Linux AppImage/deb signed. Local-first: SQLite (tauri-plugin-sql) mirror of Yjs doc + sync to DO when online.

## 9. Billing, analytics, errors, email (8)

- Credits: `usage` ledger above; plan grants monthly credits (Stripe Billing credit grants or Polar meters); AI route reserves estimated credits, settles on completion (idempotent by `ref`). Webhooks handled by a Worker, signature-verified, queued.
- PostHog: client SDK lazy-loaded after idle; server events via Worker fetch; feature flags bootstrapped from KV to avoid flicker.
- Sentry: `@sentry/cloudflare` for Workers/DOs, browser SDK lazy, source maps uploaded in CI; sample traces 10%.
- Resend: transactional (magic link, invites) from a Queue consumer; React Email templates.

## 10. Tooling (9)

pnpm 10 workspaces + Turborepo 2.11 (remote cache via Vercel or self-hosted on R2). Biome 2.6 for format/lint (one `biome.json`). TypeScript 7.0 with `tsc --noEmit` replaced by native checker; project references. Vitest 5 (unit, `@cloudflare/vitest-pool-workers` for Worker/DO tests), Playwright (editor e2e + visual regression of canvas), PGlite for DB tests. GitHub Actions: lint+typecheck+test matrix with turbo cache; `wrangler versions upload` per PR = preview URL; Neon branch per PR; Tauri build matrix on tags with signing secrets. Wrangler `--env` for dev/staging/prod, deploy via OIDC.

## 11. Performance budget (10)

| Metric | Marketing | Dashboard | Editor |
|---|---|---|---|
| TTFB (p75) | < 100 ms (edge cache) | < 150 ms (static shell) | < 150 ms |
| LCP (p75) | < 1.2 s | < 1.8 s | shell < 1.5 s; doc interactive < 3 s warm / < 5 s cold |
| INP (p75) | < 100 ms | < 150 ms | < 100 ms for tool actions; canvas pointer-move frame < 16 ms |
| CLS | < 0.02 | < 0.05 | < 0.05 |
| JS (gz, initial) | < 60 KB (Astro) / < 120 KB (Next) | < 180 KB | shell < 250 KB; engine chunk < 500 KB; total lazy unbounded but on demand |

Techniques: route-level code splitting (TanStack Router file routes, `lazy`); editor engine and each doc-type (sheet, video, site) as separate chunks loaded by `kind`; defer onnxruntime-web/WASM models and background-removal until first use (`import()` + `modulepreload` on hover of the tool); `preload="intent"` + Query prefetch on link hover/focus; service worker precache of shell + fonts (Workbox) so reopen is instant; IndexedDB persisted Query cache + stale-while-revalidate for lists; optimistic mutations with rollback; Yjs local persistence (`y-indexeddb`) so doc opens from disk then syncs; immutable hashed assets `cache-control: max-age=31536000, immutable`; Brotli; AVIF/WebP via `format=auto`; fonts subset + preload; Early Hints/103 on CF; React Compiler 1.0 on editor UI; avoid React re-render for canvas (render loop outside React, Zustand/signals for UI state); `content-visibility` on long lists; virtualize template/asset grids; move heavy compute to Workers (Web Workers/OffscreenCanvas); CI budgets via `size-limit` + Lighthouse CI, fail PR on regression; RUM via PostHog/CF Web Analytics.

## 12. Final recommended stack

- Frontend: React 19.3, Vite 8, TanStack Router 1.170, TanStack Query 5.108, Tailwind 4.3 + shadcn, Zustand, React Compiler 1.0, zod 4.6
- Marketing: Astro (or Next 16.5 static) on CF static assets
- API: Hono 4.13 on Workers (typed RPC), Better Auth 1.7 (+passkey, org, anonymous, magic link)
- Data: Neon Postgres + pgvector, Drizzle ORM (0.45 stable; evaluate 1.0 beta), Hyperdrive; R2; KV for read-mostly
- Realtime/agent: Durable Objects, partyserver 0.5 / y-partyserver 2.2 / yjs 13.6, `agents` 0.35 (pinned), AI SDK 7.1
- Desktop: Tauri 2.13 (phase 3), Electron 45 as fallback
- Payments/obs: Polar (or Stripe 23), PostHog, Sentry cloudflare 11, Resend 6
- Tooling: pnpm 10 + Turborepo 2.11, Biome 2.6, TypeScript 7.0, Vitest 5, Playwright 1.65, GitHub Actions + wrangler

## 13. Monorepo layout

```
arture/
  apps/
    marketing/        # Astro (or Next static); /, /pricing, /templates (SEO)
    web/              # Vite SPA: dashboard + editor shells (TanStack Router)
    api/              # Hono Worker: auth, REST/RPC, presign, webhooks; DO bindings
    desktop/          # Tauri v2: src-tauri/, loads apps/web build
  packages/
    ui/               # shadcn + tokens
    engine/           # canvas/slide/sheet/video renderers (framework-free), workers
    sync/             # DocSync interface, Yjs bindings, y-partyserver DO classes
    agent/            # Agents SDK classes, tools, prompts, ACP bridge
    db/               # Drizzle schema, migrations, queries
    auth/             # Better Auth config, session helpers
    billing/          # credits ledger, Polar/Stripe adapter
    config/           # tsconfig, biome, tailwind presets
  infra/              # wrangler.jsonc per env, GitHub workflows, scripts
  turbo.json  pnpm-workspace.yaml  biome.json
```

Dependency rule: `engine` and `ui` never import `db`/`auth`; `web` talks to `api` only through the typed RPC client.

## 14. Migration path (from Mongo/Next)

Assumption: few real users, so downtime-tolerant cut-over; confirm with prod counts before starting.
1. Freeze schema: export Mongo (`mongoexport`) users, projects, templates, assets metadata. If < ~100 real users/projects, script a one-off import; otherwise dual-read is unnecessary anyway.
2. Stand up new `packages/db` + Better Auth on PG. Better Auth tables differ: import users with `emailVerified`, linked OAuth accounts (provider ids preserved); password hashes only if same algorithm (scrypt) else force reset / magic link. Guest users: drop.
3. Convert each canvas JSON blob to a Yjs doc (one-shot Node script using the engine's serializer), write snapshot to R2, insert `documents` + `document_snapshots`. Keep original JSON in R2 `legacy/` for rollback.
4. Assets: Cloudinary -> R2 copy by URL list (rclone/script), update keys; keep Cloudinary URLs redirecting for old shared links for 90 days.
5. Build new SPA/API in parallel on new subdomains; strangler: move marketing first (static, no data), then API, then editor.
6. Cut over DNS; run old app read-only for 2 weeks; then delete Pusher, Cloudinary, Mongo, Prisma.
Value check: if the engine's data model is still changing weekly, delay importing documents (migrate users/templates/assets only) and let early users re-create; saves a throwaway converter.

## 15. Phased rollout

P0 (1-2 wk): measure current Lighthouse/RUM; add quick wins on existing stack (lazy engine chunks, cache headers, index Mongo, drop Pusher for SSE) as baseline.
P1: monorepo + marketing static + api Worker + PG/Drizzle + Better Auth.
P2: SPA editor on Yjs + DO sync + R2 snapshots; agent DO.
P3: Tauri desktop, billing credits, templates vector search.

## 16. Open items / unverified

- Agents SDK is 0.x: API churn expected; wrap it.
- Cloudflare Images/Hyperdrive/Containers current pricing and limits; WebKitGTK WebGPU/WebCodecs status; Safari WebGPU level on min macOS; Vercel Fluid pricing. Re-check before committing.
- Astro vs Next for marketing not benchmarked here; decide with a Lighthouse spike.
- Drizzle 1.0 beta vs 0.45 stable: use stable, schema above is compatible with both.
- Better Auth anonymous-to-real account linking, DO-side session checks: prototype in P1.
