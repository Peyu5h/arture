# 02. Agent patterns from the owner's two reference repos

Design brief for the new agent layer of the creative suite. Patterns only. Names, endpoints, accounts and secrets from the employer projects are left out, and no `.env` / `.dev.vars` was opened.

Sources (read in full or skimmed as noted):

- `T` = `reference A (private repo)` (Cloudflare Worker, Think agent). README, CLAUDE.md, `.cursor/rules/*`, `.cursor/skills/*`, `docs/CODE_STRUCTURE.md`, `devdocs/{README,CODE_UNDERSTANDING,PRODUCTION_READY,lazy-connectors,p0-03,p0-04,p0-05,p0-06}.md`, `src/{index,agent}.ts`, `src/turn/prepare-turn.ts`, `src/tools/*`, `src/mcp/*`, `src/prompts/*`, `src/editor/{bridge,tools}.ts`, `src/pricing/provider.ts`, `src/history/append-only.ts`, `src/turn/{compact,early-reply}.ts`, `wrangler.jsonc` (skimmed, secrets skipped), and the installed `agents` / `@cloudflare/think` dist and README.
- `C` = `reference B (private repo)` (Python agent). `CLAUDE.md` (all 590 lines), `docs/WALKTHROUGH.md` sections 6 to 8, `docs/cost-decision doc`, `docs/evals doc` (head), `utils/llm.py`, `utils/checks.py` (head and index), `copilot/{steps,cards}.py` (signatures), `code/scripts/evaluate.py` (head). Note: `scripts/evaluate.py` is at `code/scripts/evaluate.py`.
- Not read: the the host app client (a third repo). Client skeletons below come from the installed library typings and the Think README, plus what `devdocs/p0-06-stop.md` says the client does. Marked `[lib]` where so.

Target product context (from `/mnt/data/Codes/arture/package.json`): Next.js 15.4, React 19, Hono 4, Fabric 5.5, better-auth, TanStack Query, zod 3.25. Note Think needs zod 4 (peer `^4.0.0`).

---

## 0. Executive summary (what to copy)

1. One Durable Object per conversation, one `Think` subclass, thin hub (`agent.ts`) that only wires folders. All real work in `turn/`, `tools/`, `skills/`, `permissions/`, `pricing/`, `logging/`. (T `docs/CODE_STRUCTURE.md`.)
2. The model sees a small, stable surface: skill overviews (name + description) in the prompt, `activate_skill` / `read_skill_resource` to pull bodies on demand, and two meta-tools (`search_*` / `execute_*`) for everything long-tail. (T `src/prompts/`, `src/tools/search-third-party.ts`.)
3. Code decides the step, model decides the content. Clicks that ask for the next card are answered in code with zero model calls. Every guarantee (ids exist, fonts exist, key is free) is a lookup, not a prompt rule. (C CLAUDE.md "Service rules", WALKTHROUGH section 7.)
4. Agent output for a canvas is a typed, validated op (discriminated union), rendered as a card with Apply/Undo, applied by the client. (C cards + T `emit_card`.)
5. Cost is measured per turn and designed in: small context blocks sent only when needed, append-only history for prompt cache, compaction below the price tier, cheap model for routing/titles/early reply, stall timeouts, one provider file. (C `utils/llm.py`, T `src/history/append-only.ts`, `src/turn/compact.ts`; C `cost-decision doc` measured the cost of getting this wrong.)
6. Discipline: think first, simplest code, surgical diffs, a runnable check named before claiming success, tests in a mirrored `tests/` tree, grill -> plan -> build -> diagnose phases.

The single most useful measured fact in the two repos: the same job cost about $0.13 per job on the tight Python service (6-8k token prompt per call, clicks in code) versus $0.26 to $1.72 per job on the Think agent (27-30k token prefix of system prompt plus full tool catalog on every step, skill references accumulating in history, 855k input tokens vs 90k). (C `docs/cost-decision doc` sections 1 and 2.) Think gives you transport, persistence, resume and HITL for free, but the prefix discipline is on us.

---

## 1. Agent turn on Cloudflare Think / Agents SDK (reference A)

### 1.1 Packages (T `package.json`)

| Package | Version range | Installed |
|---|---|---|
| `@cloudflare/think` | `^0.17.0` | 0.17.0 (README says "Experimental") |
| `agents` | `^0.22.0` | 0.22.0 |
| `ai` (AI SDK 7) | `^7.0.93` | 7.0.93 |
| `@ai-sdk/openai` | `^4.0.60` | 4.0.60 |
| `zod` | `^4.5.4` | 4.5.4 |
| `wrangler` | `^4.129.0` | |
| `@cloudflare/vite-plugin` | `^1.54.4` | |
| `vite` | `^8.2.2` | |
| `typescript` | `^7.0.2` | |
| `@cloudflare/workers-types` | `^5.20260907.1` | |
| `@cloudflare/puppeteer` | `1.4.0` | cloud browser for page tools |

Think peers: `agents >=0.20.2 <1`, `ai ^6 || ^7`, `zod ^4`, optional `react ^19`, `@ai-sdk/react ^3 || ^4`.
Runner: `bun test` (hand-rolled fakes, no workers vitest pool). Package manager: bun.
`vite.config.ts` is just `plugins: [agents(), cloudflare()]` (`agents/vite` bundles skills and provides the virtual module `agents:skills/<dir>`).
`wrangler.jsonc`: `compatibility_flags: ["nodejs_compat"]`, `observability.enabled`, DO bindings, sqlite-class migrations (`new_sqlite_classes`), `limits.cpu_ms: 300000` (long tool awaits happen inside the turn), per-env blocks.

### 1.2 Process shape

```
browser --WebSocket /agents/<class>/<conversationId>?token=...--> Worker fetch
  Worker: CORS preflight -> verify JWT -> side routes (HTTP) -> routeAgentRequest(env, {onBeforeConnect, onBeforeRequest, props})
  Durable Object (class extends Think): one per conversation id, SQLite-backed
     onStart (fast: <4s WS upgrade) -> onConnect (gate) -> onMessage (custom frames)
     beforeTurn -> [model stream: onChunk, beforeToolCall, afterToolCall, onStepEnd] -> onChatResponse | onChatError
```

Room name is the durable conversation id, so the DO key and the ledger key are the same. (T `devdocs/CODE_UNDERSTANDING.md`.)

Door skeleton (generic, from T `src/index.ts`):

```ts
export { Agent } from "./agent";
export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext) {
    const pre = corsPreflight(req); if (pre) return pre;
    const auth = await authenticate(req, env);            // JWT, ES256 public keys by kid
    const side = await handleSideRoutes(req, env, auth);  // /image-describe etc, plain HTTP
    if (side) return withCors(req, side);
    const res = await routeAgentRequest(req, env, {
      onBeforeConnect: () => (auth.ok ? undefined : unauthorized(auth.status)),
      onBeforeRequest: () => (auth.ok ? undefined : unauthorized(auth.status)),
      props: auth.ok ? { verified: toSession(auth.claims) } : undefined,
    });
    return withCors(req, res ?? new Response("Not found", { status: 404 }));
  },
} satisfies ExportedHandler<Env>;
```

Rules the repo enforces here: unsigned requests never reach the DO; identity is re-verified per socket and stored in `connection.state`; body-supplied account/user ids are overwritten by the verified session (`bindVerifiedTurn`); catch-all returns CORS on 500 (otherwise the browser reports it as CORS failure).

### 1.3 The agent class

Skeleton from T `src/agent.ts` (26 KB, real file is a hub of hooks):

```ts
export class DesignAgent extends Think<Env> {
  sendReasoning = true;
  includeMcpTools = false;                       // MCP tools go through our own wrappers
  waitForMcpConnections = { timeout: 0 };        // never block a turn on tools/list
  contextOverflow = { reactive: true, proactive: { maxInputTokens: LIMIT } };
  mediaEviction = { minPartBytes: 512 * 1024 };  // keep cache; evict only huge parts

  getModel() { return createChatModel(this.env, { billing: () => this.billing }); }
  getSkills() { return [bundledSkills]; }        // import from "agents:skills/prompts/skills"
  getTools() { return { ...localTools(this.env, this), ...canvasTools(this) }; }
  configureSession(s: Session) {
    return s.withContext("core", { description: "operating rules", provider: { get: async () => systemPrompt() } })
            .compactAfter(THRESHOLD, { tokenCounter }).onCompaction(summarize);
  }
  async onStart() { /* load session from DO storage; NO network */ }
  async beforeTurn(ctx: TurnContext) { return prepareTurn(this.env, this, ctx); }
  beforeToolCall(c: ToolCallContext) { /* memory only */ }
  afterToolCall(c: ToolCallResultContext) { /* memory only */ }
  onChatResponse(r: ChatResponseResult) { return finishChat(this, r); }
  onChatError(e: unknown) { return failTurn(this, e); }
}
```

Constraints in the repo's own rules (T `docs/CODE_STRUCTURE.md` section 4):

- Stream hooks (`onChunk`, `beforeToolCall`, `afterToolCall`, `onStepEnd`) must not `await` network. Append to an in-memory `TurnRecord`; throttle flush.
- `onChatResponse`: persist first, then `keepAliveWhile(() => flushTraces())`. `DurableObjectState.waitUntil` does not extend DO life, pending I/O inside `keepAliveWhile` does.
- `onStart` fast; fill an empty room lazily on first `get-messages`.
- Think internals are monkey-patched in a few places (`onRequest`, `onConnect`, `_assembleModelMessages`); a test (`tests/history`) guards that the private hooks still exist and falls back to Think's behaviour with a logged error if not. Copy this guard idea if we ever patch.

### 1.4 beforeTurn pipeline (T `src/turn/prepare-turn.ts`)

Order, returns a config object Think uses for this turn:

1. Short-circuit: client sent `body.generationStopped` -> persist "stopped" reply, throw `StoppedTurnError` (throw is the only way to skip the model).
2. Resolve trace id (browser-minted UUID, continuation adopts stored id). Open turn record.
3. Bind identity (`turnSession` from the sending socket, not the body). Owner gate: same user and same impersonation flag as the ledger's owner, else throw.
4. In parallel: tool-permission grade (cached 30 min in a small DO `ToolGradeCache`), ledger history if cold, moderation. Await all; model waits for moderation, not for MCP.
5. Persist the user message in background (not on continuation). Persist-before-model only for the blocked/stopped paths.
6. Inject per-turn context as a tagged block on the latest user message only (`<editor-context>`, `<product-context>`); stripped from older turns in the model view, kept in storage.
7. Set `billingContext` (user message id is the attribution key; must exist before `getModel()`).
8. Compute the visible tool set: generated catalog filtered by grade, minus withheld skills/tools; return `activeTools` (names the model may see) and `tools`.
9. Return `{ messages, tools, activeTools, maxSteps: 30, stopWhen, providerOptions:{openai:{reasoningEffort, reasoningSummary:"auto", parallelToolCalls:true}}, experimental_transform }`.
10. Schedule a background title job (cheap model, fail-open).

`ctx.continuation` is false for a fresh user message, true when Think re-calls the model after tools or an approval. Do not re-persist or reset per-turn editor state on continuation.

### 1.5 Client connection, state sync, resume `[lib + T devdocs]`

- Browser opens PartySocket-style WebSocket to `/agents/<class-kebab>/<room>`; auth token in query (`?token=`) for the socket, Bearer for HTTP. Same-origin proxy required in dev (HTTPS page cannot open `ws://localhost`).
- Library clients (typings confirmed in `node_modules/agents/dist`): `useAgent` from `agents/react`, `useAgentChat` from `@cloudflare/think/react` (and `agents/chat/react`), and `WebSocketChatTransport` from `agents/chat/transport`. Think README: "Connect from the browser with `useAgentChat` from `@cloudflare/think/react`".
- reference A's own client is a custom engine (not the hooks): `a custom chat engine class` uses `WebSocketChatTransport({ cancelOnClientAbort: false })` and exposes only `send / reset / fetchHistory / resume / stop`. The controller never knows about Durable Objects. (T `devdocs/CODE_UNDERSTANDING.md`, `p0-06-stop.md`.)

Client skeleton `[lib, unverified against our version]`:

```tsx
const agent = useAgent({ agent: "design-agent", name: projectId, query: async () => ({ token: await getToken() }) });
const { messages, sendMessage, status, stop, addToolResult, addToolApprovalResponse } =
  useAgentChat({ agent, resume: true, onToolCall: ({ toolCall }) => runClientTool(toolCall) });
```

State and resume behaviour:

| Concern | How |
|---|---|
| Transcript | Stored in DO SQLite by Think. Cold room: client `GET /agents/<class>/<room>/get-messages`; reference A wraps `onRequest` so an empty room hydrates from its durable ledger first (T `agent.ts` `installSettledHistoryRefresh`). |
| Reload mid-reply | `ResumableStream` buffers chunks in the DO; client calls resume probe on every connect and replays. Mid-stream, `onChunk` marks dirty and `onStepEnd` upserts the partial assistant to the ledger at most every 2 s so reload shows it. |
| Multi-tab | Think broadcasts stream to all connections; `CF_AGENT_MESSAGE_UPDATED` after client tool results. Per-connection state holds `{verified, canWrite, exp}`; a scheduled `closeExpiredSockets` closes at JWT expiry (code 4001). Close codes: 4001 unauth, 4003 gone. |
| Custom frames | Plain JSON strings over the same socket, handled in `onMessage` before Think sees them: `STOP_GENERATION`, `CSAT_SUBMIT`, `EDITOR_ATTACH`; server pushes `EARLY_REPLY_STATUS/REPLACE`, `CONVERSATION_TITLE`. |
| Eviction | Think always enables durable chat recovery (turns survive DO eviction); separate from resumable streams. |
| Tab close vs Stop | `cancelOnClientAbort` stays false: disconnect does not stop. Only an explicit Stop does. |

### 1.6 Stop / abort

Flow (T `devdocs/p0-06-stop.md`, `agent.ts` `onMessage`):

1. UI Stop -> client calls Think cancel (`cancelActiveServerTurn`) and sends `{type:"STOP_GENERATION"}`.
2. `onMessage` records `stoppedAt` in DO storage and sets a stop flag in the ledger (so another tab/reload sees it); ledger owns freshness (5 s window), turtle does not do the math.
3. `onChatResponse` fires with `status: "completed" | "aborted" | "error"`; partial assistant is already persisted by Think; copy it to the ledger for all three statuses.
4. A send racing the stop carries `body.generationStopped: true` and is answered in `beforeTurn` with a persisted "Response stopped." plus a thrown `StoppedTurnError`.
Do not treat every `aborted` as a user stop (eviction/recovery also aborts); set the flag only from the explicit frame.

```ts
async onMessage(conn: Connection, msg: WSMessage) {
  const frame = typeof msg === "string" ? safeJson(msg) : null;
  if (frame?.type === "STOP_GENERATION") {
    this.stoppedAt = Date.now();
    this.scheduleBackground(saveStoppedAt(this.ctx.storage, this.stoppedAt));
    this.scheduleBackground(setLedgerStopFlag(this.env, this.name, identityOf(conn)));
    return;
  }
}
scheduleBackground(work: Promise<unknown>) { void this.keepAliveWhile(() => work); }
```

### 1.7 Persistence layers

- Think's DO SQLite: live cache, in-flight stream, compaction overlay (nothing deleted; `search_history` / `read_history` tools reach raw rows after compaction).
- Durable ledger outside the DO (their backend `chat_message_v2`): user message saved in background at turn start; assistant saved at `onChatResponse`; ownership/ACL decided there. History fails closed if the ledger is down. For us this is Postgres/Drizzle via our Hono API, not a second Worker.
- `append-only.ts`: replaces Think's `truncateOlderMessages` (which rewrote old tool outputs every turn and broke prompt cache) with a bounded-once tool output view (`boundToolOutputs`, `MAX_MODEL_TOOL_RESULT_CHARS`). Compaction (`turn/compact.ts`) is the one deliberate cache miss: triggers at 200k tokens (below the provider's 272k price tier), keeps head 1 message and a 40k-token tail, summary call goes through the billed provider.

### 1.8 Tool approval (HITL)

- Native AI SDK flag: `tool({ ..., needsApproval: true | async (input) => boolean })`. Think pauses the turn, client shows Approve/Reject, replies `CF_AGENT_TOOL_APPROVAL`, turn continues with `continuation: true`. (T `generated-tools.ts` line ~134, `tools/feature-flags.ts` line ~102.)
- Granularity: a wrapper tool (`execute_fe_tool`) sets `needsApproval` per inner call by name: `async (input) => allowed.has(inner(input)) && needsApproval(inner(input))`. Approval policy is data, not code in each tool.
- Read-only sessions (`auth/read-only.ts`): wrap every tool with `needsApproval` forced on for anything not read-only.
- Workflow (no human) runs use `getActions()` returning `kind: "durable-pause"` for tools above policy; resume via `approveExecution` / `rejectExecution` on the DO. Chat HITL for publish tools was later explicitly deferred (devdocs/p0-05) and grade filtering (tool invisible) used instead. Lesson: visibility is a stronger gate than a pause.

### 1.9 Cost metering / pricing (T `src/pricing/*`, `devdocs/p0-03-pricing.md`)

- `getModel()` returns an OpenAI-compatible provider whose `fetch` is a wrapper that reads the billing context at send time (not at construction) and stamps headers: account, user, explicit impersonation `"true"/"false"` (absent is treated as free by the peer, so never absent), conversation id, message id (the user message id), usecase. Maps 402 to a user-visible out-of-credits message; user-limit 402 has its own body code.
- Every billed surface carries the same headers: LLM, each MCP `tools/call` (sticky `addMcpServer` headers cannot carry a per-turn message id, so own HTTP `callMcpTool`), compaction, early reply, title. Local tools post usage after success only; meta-search not billed. Never double-bill; `afterToolCall.success` is also true for blocked/substituted calls, so do not bill there.
- Fail closed: pricing unreachable at the gate means no turn.
- `assertPricingConfigured(env)` throws in `beforeTurn`; BYOK body fields ignored.
- Usecase can change mid-turn when a skill activates (`applyActivatedSkillUsecase` in `afterToolCall`): price by what the user is doing.

```ts
export function pricedFetch(read: () => Billing | null, base = fetch): typeof fetch {
  return async (input, init) => {
    const b = read(); if (!b) throw new PricingDenied("no billing context");
    const h = new Headers(init?.headers); for (const [k, v] of Object.entries(headersFor(b))) h.set(k, v);
    const res = await base(input, { ...init, headers: h });
    return res.status === 402 ? outOfCredits(res, b.language) : res;
  };
}
```

### 1.10 Moderation (T `devdocs/p0-04-moderation.md`, `src/moderation/`)

Call the provider's moderation endpoint directly inside `beforeTurn`, in parallel with other prep. Flag -> mark conversation flagged in ledger, upsert a durable blocked assistant reply, then throw (Think has no skip-stream flag; upsert first because `onChatResponse` will not fire for a turn that fails before assistant parts). Already-flagged conversation never reaches the model. Fail open on timeout. Strip injected context tags from the moderation window.

### 1.11 Other turn features worth copying

- Early reply (`turn/early-reply.ts`): a 5 s-bounded small-model call runs beside the main one and returns `{text, needsMain}`. If it finishes before the first main token and `needsMain` is false, it becomes the saved reply; otherwise it streams as a status line. Timeout/throw/unparseable -> null. Billed through the same provider. Skipped when a skill is pinned.
- Follow-up chips: `experimental_transform` holds a follow-up block until finish and forwards it only if it is 3 usable suggestions and no approval is open; invalid blocks are dropped, never fail the chat.
- Pinned skill (`pinnedSkill(ctx.body)`): a docked surface tells the agent which skill is live, so skill routing is not a model decision there. Measured reason: "skill routing is a model decision; one miss gives a generic answer with no card" (C `cost-decision doc` risks). For us: each editor (canvas, deck, doc, sheet) pins its skill.
- Idempotent workflow submit (`submitMessages`, `inspectSubmission`, `cancelSubmission`): background/headless runs reuse the same agent class with a different object name (`wf:{instance}:{block}`), no socket, no persistence of chat transcript. Page tools fall back to a cloud browser when no client tab owns the turn.
- Client tools through a bridge (`src/editor/bridge.ts`): server asks the one owning connection to run something in the page (`request(connectionId, turnId, tool, args, signal)`), timeout and abort aware, resolves `{result|error}`; never broadcast. Think also has native client tools (`CF_AGENT_TOOL_RESULT`). For canvas ops prefer the native mechanism unless we need the owner-only semantics.
- `tests/history` style guards; `build-info.ts` stub.

---

## 2. Skills system

### 2.1 Format (T `.cursor/skills/turtle-skill-author/references/format.md`, `src/prompts/skills/*`)

Directory `src/prompts/skills/<folder>/SKILL.md` (+ optional `references/*.md`, scripts). YAML frontmatter:

```yaml
---
name: design-poster            # what activate_skill takes; folder name may differ
description: >                 # the ROUTING pointer. job + trigger phrases + at least one "Do NOT use ... (other-skill)"
  Create a poster ...  Do NOT use for slide decks (presentation-deck) or logos (brand-kit).
---
```

Optional frontmatter fields supported by the SDK parser (`agents/skills`): `compatibility`, `license`, `allowed-tools`, `metadata`.

Body template the owner enforces (so the system prompt can route on fixed slots): `# Title` -> optional single-capability banner -> `## Capability Selection` table (intent -> capability id, out-of-scope rows name another skill, plus a Default line) -> per capability: One-line purpose, Tools, When to use, When NOT to use (each names a redirect), Prerequisites, Disambiguation, numbered Execution Protocol with explicit tool calls, Output Contract -> optional `## Multi-Capability Chains` (origin, trigger, sequence, data handoff, short-circuit). Long material goes to `references/*.md`, pointed at from the one step that needs it. Done check includes "tool names exist in the repo, spelled the same" and a contract test (`tests/prompts/skill-contract.test.ts`) that locks tool names for key skills.

### 2.2 Loading and progressive disclosure (verified in `node_modules/agents/dist/skills/index.js`)

- Build time: `agents/vite` plugin bundles each skill folder into a manifest (`fromManifest`), exposed as `import bundledSkills from "agents:skills/prompts/skills"` (a `SkillSource`: `id`, `fingerprint`, `list()`, `load(name)`, `readResource(name, path)`). `getSkills()` on the agent returns an array of sources; sources can also be R2-backed (`r2(bucket, {prefix})`) or custom wrappers. reference A wraps the bundled source in `bindGatedSkills(...)` to hide skills per account/plan/connection.
- Level 1 (every turn, cheap): `SkillRegistry.snapshot()` builds `catalogPrompt` = "Available skills. When a task matches a skill, use activate_skill with its name before proceeding." + one line `- name: description` per skill. This is the only skill text in the prompt. reference A's own prompt says the same thing: "Skill names and one-line descriptions live in Think's skills block, not in this prompt." (T `system-prompt.ts` header.)
- Level 2 (on demand): tool `activate_skill({name: enum(skillNames)})` returns `<skill_content name="..."> body </skill_content>` plus a `<skill_resources>` file list.
- Level 3 (on demand): `read_skill_resource({name?, path})` returns one file (`references/...`), qualified path `skill/references/x.md` allowed; `../` rejected. `run_skill_script` only exists when a script runner is configured.
- Prompt rule layer on top (T `prompt.md` Step 1'): match -> activate once per skill per turn (hard rule, loops were observed), announce which skills, load only the reference files needed, capability enquiries answered from the catalog with no tool, unreachable skill -> say so. Step 2 routes inside a loaded skill by the Capability Selection table; global override text above the table wins.
- Cost note: the skill body and references stay in history after activation (C cost-decision doc: this is why design turns read 140k-180k tokens). Keep bodies short, split references, prefer code-built cards over skill prose for fixed flows.
- Gate layer (`permissions/skill-gate.ts`): `withholdForContext({accountData, accountId, connectedConnectors, ...})` returns `{skills, tools}` sets to hide; `omitWithheldTools` removes them from `activeTools`. Gates read context, return names; a runner unions them. A system prompt must not list gated tools by name (they are advertised via their own schema only).

### 2.3 Proposed skills for our suite

System prompt (about 1k tokens) stays product-neutral; app type and pinned skill come in `ctx.body`.

| Skill (`name`) | App | Owns | Key tools (all `snake_case`) | References |
|---|---|---|---|---|
| `design-poster` | canvas | poster/social/flyer from a brief: format, hierarchy, copy, image, apply | `get_canvas_state`, `propose_design_ops`, `generate_image`, `search_assets` | `references/formats.md` (sizes, safe margins), `references/hierarchy.md` |
| `brand-kit` | canvas, all | read/apply brand colors, fonts, logos, voice; create kit from a URL or logo | `get_brand_kit`, `propose_design_ops`, `extract_palette` | `references/kit-schema.md` |
| `layout-grid` | canvas, deck | grids, alignment, spacing, auto-layout, distribute, snap to margins | `get_canvas_state`, `propose_design_ops` | `references/grids.md` |
| `typography` | canvas, deck, doc | pairing, scale, line-height, contrast, font availability | `list_fonts`, `propose_design_ops` | `references/scale.md` |
| `presentation-deck` | deck | outline -> slides -> speaker notes, consistent master | `get_deck_state`, `propose_deck_ops` | `references/storyline.md` |
| `doc-writer` | docs | outline, draft, rewrite selection, tone, cite from sources | `get_doc_state`, `propose_doc_ops` | `references/structure.md` |
| `sheet-analyst` | sheets | clean, formulas, pivots, charts, explain trends | `get_sheet_state`, `run_sheet_query`, `propose_sheet_ops` | `references/formulas.md` |
| `video-cut` | video | trim, captions, B-roll, pacing, aspect-ratio reframe | `get_timeline_state`, `propose_timeline_ops`, `transcribe_media` | `references/pacing.md` |
| `site-builder` | web | page from brief -> sections -> components -> publish | `get_site_state`, `propose_site_ops` | `references/sections.md` |

Rules for authoring (copy from T): one capability per request; description must say when to fire and when not, with a named redirect; tool names must already exist; do not register skills in tool code; tests lock tool names for core skills; verify with a skill-verify pass (a read-only reporter subagent in T) instead of re-reading your own edit.

Cross-skill chain example: `design-poster` -> (needs brand) -> `brand-kit` -> back; encode as `## Multi-Capability Chains` with data handoff and short-circuit rule so a kit already in context is not re-read.

---

## 3. Lazy tool / MCP pattern

Goal: the model's tool list stays small (the single biggest per-step cost driver) while long-tail integrations remain reachable.

T structure:

- Connector = class `{ name, url, isCritical, displayName, resolveAuth(env, accountId) -> headers | null }` in `src/mcp/connectors/<name>.ts`; one line in `registry.ts`. URLs come from the backend's connector metadata, not token payloads.
- Critical connector (the product's own MCP): attached every turn; its tools are advertised, from a build-time generated catalog (`scripts/generate-mcp-tools.mjs` -> `src/mcp/generated/*.ts`) so no `tools/list` round trip blocks a turn. Codegen refuses to write if an allowlisted tool is missing. Direct-advertised tools are a short allowlist; the rest sit behind a second wrapper (`search_fe_tools` + `execute_fe_tool`).
- Lazy connectors (about 19): NOT in the tool list. Skill describes the connector; the model calls:
  - `search_third_party_tool({ query, connector_name? })` -> matching tool names, descriptions, `inputSchema`. Empty query lists all for the connector.
  - `execute_third_party_tool({ connector_name, tool_name, tool_args })` -> first call attaches the MCP session (one DO-lifetime session per connector), later calls reuse. Tool descriptions say "always search first, do not guess parameter names".
- Selection gate: body `connectors: [...]` (user-selected in the UI) -> `refuseUnselectedConnector`. A connector's skill is only visible when the account has it connected (`connectedConnectors` in the gate context; unknown = hide nothing).
- Correctness lesson (`devdocs/lazy-connectors.md`): search must return live `tools/list` names, never static skill "capability" stubs. If connected and no live session, attach on search, then list. `execute` rejects any name not in the live list and returns the live list instead of calling it. Static catalog only for connectors with a vetted fixed list (GA4, Figma).
- Per-call billing/identity headers on every `tools/call` (own HTTP client with 404/400 re-init retry), so metering does not depend on session headers.
- No MCP await in stream hooks; MCP await inside tool execute is fine (cpu_ms 300000).

Proposed for us:

```ts
// Always visible: ~6 local tools + skill loaders. Long tail behind two meta-tools.
export function createSearchTool(env: Env, host: Host) {
  return tool({
    description: "Search integration tools (unsplash, figma, google_drive, ...). Returns names + inputSchema. Call before execute_tool.",
    inputSchema: z.object({ query: z.string(), connector: z.string().optional() }),
    execute: async ({ query, connector }) => host.allowed(connector) ?? searchCatalog(env, host, query, connector),
  });
}
export function createExecuteTool(env: Env, host: Host) {
  return tool({
    description: "Run one tool from search_tool. Do not guess params.",
    inputSchema: z.object({ connector: z.string(), tool: z.string(), args: z.record(z.string(), z.unknown()) }),
    execute: ({ connector, tool, args }) => executeLive(env, host, connector, tool, args),
  });
}
```

What goes eager vs lazy in the suite:

| Eager (in `activeTools`) | Lazy (search/execute) |
|---|---|
| `activate_skill`, `read_skill_resource`, `search_history`, `read_history` | Stock/image libraries, Figma/Drive/Notion import, Google Fonts beyond local list, Slack/Email send, analytics, third-party publish targets |
| The app's own state reads and `propose_*_ops` for the pinned app | Cross-app tools (an editor not pinned) |
| `generate_image` (billed) | Specialty media tools |

`activeTools` per turn = pinned-app tools + loaders + meta-tools minus withheld. Keep `parallelToolCalls: true`, `maxSteps` around 30.

---

## 4. From reference B: mapping to a canvas editor agent

### 4.1 Architecture (C `CLAUDE.md` Layout, WALKTHROUGH section 6)

Three agents, one idiom: Intent Agent (one structured call, folds exchange into a typed intent), Designer (reads the account, ends in one schema), Assistant (streaming loop over a handful of pydantic "tool shapes"). `utils/` is code with no model call (checks, projection into cards, progress), `copilot/steps.py` decides which card a turn gets. Nothing that streams designs; nothing that designs streams. All wording in one `prompts.py`. LangChain only, no framework on top (crewai measured and removed: 7.3 s import, 370 MB).

Wire contract: one bare JSON object + newline per frame, `type` plus payload (`reasoning`, `answer`, `tool`, `ask`, `navigate`, `continue`, `done`, `error`). Add an event type server and client in the same commit. An event the UI does not read does not go on the wire. Error frames carry a reference id, never the exception.

### 4.2 Code decides the step, model decides the content (C WALKTHROUGH section 7 table)

Code: which field to ask next, rejecting an out-of-order question, fixed cards, rule type from approach, id existence, a key being free, what each section's card shows and writes, what is left, which card a turn gets, clicks on Apply/Go ahead/I've created it (answered in 0.3 s with no model call), a revision keeping names, reasoning text never naming a tool.
Model: what the person meant, wording of a question and its options, the design content (names, copy, variables), explanations.
Corollaries worth stealing: a click is filed into the field its card asked, in code; confirming is an act that sets state (`intent.confirmed`), any real change clears it; the model gets a "nudge" only when state says a card is owed (match state, never what the model wrote); gate directions are opposite (design tool refuses an incomplete intent, ask tools refuse a complete one).

Canvas mapping:

| reference B | Canvas agent |
|---|---|
| Section (Basics, Variables, ...) | Surface: whole canvas, selection, page, brand kit panel |
| Intent (goal, surface, change, approach) | Brief: format, audience, goal, message, brand kit id, constraints |
| Setup card with Apply | `DesignOps` card: preview + Apply + Undo |
| Confirmation card in code | "Here's the plan" card (format, palette, hierarchy) built in code from the brief |
| `<existing_items>` read in code | `<canvas_state>` (compact JSON of nodes, ids, bounds, styles), `<brand_kit>` read in code before the model runs |
| "recommend, never create" | Apply is a client action; model never writes, client applies ops and keeps undo |
| `Navigate` frame | `select_node` / `focus_page` frames the client executes |

### 4.3 Typed cards with Apply (C `cards.py`, T `src/tools/card-emit.ts`)

- A card is a typed payload built by the server, rendered by the client in one mode (`closed | question | decision | setup`), one primary button whose label names the effect, Applied state disabled with Undo beside it. Only the newest card takes input; superseded cards collapse; identical card never drawn twice; revised card replaces the unanswered one and keeps `before` so Undo reaches the state before either.
- Cards travel as model tool calls whose zod schema `.describe()` text is the prompt (T `cardInput`: option counts, when a badge is allowed, etc.). Malformed cards are refused by `emit_*_card` with a readable error; `stopWhen: cardsShown` ends the turn once a card is drawn (a card ends the turn and nothing is written after it). In T the card rides `<custom-ui>` JSON envelopes in assistant text; the transcript persists the tag, the model view strips preview-only types (`STRIPPED_CUSTOM_UI_TYPES`). For us prefer a typed UI message part / tool-result part over text envelopes.
- Question cards: every question names the field it asks; no free-text box, always "Something else" added by the client (costs no turn); an option is a suggestion that lands in the composer, only a decision sends on click.
- Row carries the patch key it writes, so the client matches by key; value the user edited or deleted is a decision, never re-applied (`handEdits`: `edited`/`cleared`).
- Broadcast carries the patch object itself so undo state is the same object.

Canvas version of the op set (illustrative, generic):

```ts
const Op = z.discriminatedUnion("op", [
  z.object({ op: z.literal("add_text"), id: z.string(), text: z.string(), role: z.enum(["headline","subhead","body","cta"]), box: Box }),
  z.object({ op: z.literal("add_image"), id: z.string(), assetId: z.string(), box: Box, fit: z.enum(["cover","contain"]) }),
  z.object({ op: z.literal("style"), target: z.string(), tokens: z.object({ fill: Color.optional(), font: z.string().optional(), size: z.number().optional() }) }),
  z.object({ op: z.literal("move"), target: z.string(), box: Box.partial() }),
  z.object({ op: z.literal("delete"), target: z.string() }),
]);
export const proposeDesignOps = tool({
  description: "Propose edits to the canvas as ops. The user sees a preview with Apply. Never describe ops in prose.",
  inputSchema: z.object({ title: z.string(), reason: z.string(), ops: z.array(Op).max(40) }),
  execute: async (input) => settle(input, await canvasSnapshot()),   // code checks, returns card
});
```

Client applies ops optimistically to the Fabric canvas (command pattern: each op has an inverse computed from the pre-state; one Apply = one undo step; Undo restores the pre-state; re-edit by hand marks rows `edited`). The server never mutates the canvas; Fabric JSON in Postgres is source of truth. For ephemeral previews render ops on an overlay layer before Apply.

### 4.4 Grounding and verify-before-claim (C CLAUDE.md "Grounding", "Safety", `utils/checks.py`)

Rules to import verbatim in spirit:

1. Before asserting anything about the product/world, verify it by a live read; mark UNVERIFIED next to anything not checked. Source priority: current request, then something you verified this session, then code, then CLAUDE.md, then docs.
2. The model may only name an entity that appeared in a read. A prompt rule is a request, a lookup is a guarantee: `settle()` is one pass over the design in plain Python resolving what the model named (free key, real metric id, real event, place in the product's own lists, JSON parses, duplicate exists) and dropping or repairing it. "A check that can hallucinate is not a check."
3. `checks.review` is a table of `(when, level, section, message)`; each note lives on the card that owns it.
4. A model-written URL never ships: cite as `[[n]]`, the stream swaps the real link. Product questions answered from retrieved docs in code every typed turn (not a model tool; as a tool the model skipped it 5 times in 6).
5. Silent-failure awareness is the product (a metric on an event nobody fires). For canvas: a font not loaded, an asset not in the kit, text overflow, contrast below WCAG, off-canvas bounds, hidden layer, locked node, unreachable CTA.

Canvas `settle()` checks (all code, no model): target ids exist in the snapshot; node not locked; font exists and is loaded or substitutable; asset id exists in project/kit; box inside page and above min size; colors are kit tokens or valid hex; text fits (measure via Fabric), contrast ratio, minimum font size by format; op count cap; duplicate op dedupe; no op references a node created later in the same batch unless the id is declared earlier. Failures return `{error}` the model can act on; a tool never raises into the loop (T/C both).

### 4.5 Single provider file (C `utils/llm.py`)

Only module that names a provider. `chat(effort, thinking, design)` cached, picks deployment, sets `reasoning.effort` only for models that support it (parse model name), `use_responses_api`, stall timeout (45 s chat, 90 s design) and one retry (default client was 10 min with 2 retries), `filtered(error)` classifies provider content-filter refusals so the turn ends politely. Embeddings in the same file with explicit dimensions and a 10 s timeout. `config.py` reads env through one function; no hardcoded hostnames. T equivalent: `src/pricing/provider.ts` (`createChatModel`) is the only file that builds a model, wraps fetch for billing, and handles BYOK and 402; `DEFAULT_MODEL` constant lives there; early-reply, title and compaction call the same factory.
For us: `agent/model.ts` (or `src/ai/provider.ts`) exports `chatModel({tier: "main"|"design"|"fast", billing})`. One place to switch to the Vercel AI Gateway if desired. Measure before changing model tier (C: mini attached the wrong metric 2/3, so design uses the bigger model; reasoning `low` took turns from 18-24 s to 7-9 s).

### 4.6 Tracing (both repos)

- One id per turn minted by the browser (32 hex / UUID); server binds it, root span uses it as trace id, every log line prints its first 8 chars, `done`/`error` frames return it and the UI shows "Reference". Session id = account + conversation, not the flag/project alone. Account id hashed in traces (`anonymous()`), messages scrubbed (emails, phone-like numbers, 9+ digits) before prompt or span; no PII library, three regexes. (C `utils/helper.py`.)
- Langfuse optional, imported only in one helper, every entry point a no-op without keys; do not call deprecated `set_trace_io`; code-only runs and golden runs never trace (14,382 of 15,712 traces were golden runs); evals trace under an `eval` environment.
- T: `TurnRecord` in-memory with `skills`, `skillsFingerprint`, `toolsAvailable`, `activeTools`, `inputMessages` (as the model saw, after context injection), step timings, first-token time ("s12"), moderation result, cached input tokens, reasoning effort; multiple sinks (turtle-logger, Langfuse, Fluent Bit, Mixpanel) each in its own folder, written after persist inside `keepAliveWhile`; Langfuse flush throttled on step boundaries. Tool analytics per call (name, failed, duration).
- Per-turn log line to a `turns` collection with TTL (90 days): account, user, project, surface, scrubbed message (500 chars), steps run/refused, card titles, error, finished flag, seconds. Thumbs score the trace and are kept past expiry.
- A failure a turn recovers from goes through `degraded()` (logs + marks span WARNING) so fallbacks are visible.

### 4.7 Evals with reference scenarios

- `code/scripts/evaluate.py`: every scenario in the reference corpus that carries an expected design is run 3 times (pipeline nondeterministic; "three runs is the floor for a yes/no read, a rate needs ten"); checks are small pure functions in a `CHECKS` dict (`right_type`, `right_variables`, `real_key`, `real_metric`), score printed as 168 to 175 of 180; trace env `eval`. A check that only tests a dict lookup is deliberately omitted.
- `scripts/golden/`: snapshot every code-only path (2,970) before and after a refactor, then diff; proves a no-behaviour-change refactor.
- `scripts/demo.py`: plays about thirty customer conversations as the panel sends them; `docs/TEST.md` names scenario per case; `tests/test_conversations.py` plays real conversations through a running service, `pytest -n 6`.
- Newer (`docs/evals doc`): scenarios with `id, account, section, opening, facts, disruptions, max_turns, expect, source, last`; a simulated user (small model) knows hidden facts and gives them only when asked, clicks options, says "go ahead" when the plan matches, with scripted disruptions (a question mid-flow, a correction at the plan, a change after the design); scored by code only; live thumbs-down traces become new scenarios; runs on two commits are comparable; costs no production turn, writes nothing.
- Rule: a billed turn costs real money; never re-test what passed; replay code-only paths first; ask before restarting stopped agents.

Canvas eval set proposal (in `evals/`): reference briefs per skill (poster 1:1, story 9:16, deck title slide, resume doc, sheet pivot), canvas fixtures (empty, one image, messy layout), expected property checks as code (ops valid, all text inside bounds, contrast >= 4.5, uses kit fonts/colors, node count in range, no op on locked nodes), disruptions ("make it bigger", "use my brand", "undo that"), 3 runs, golden snapshot of every code-only path (`settle`, card builders, step selection), nightly diff, trace env `eval`.

### 4.8 Cost discipline (C CLAUDE.md "Every block of context earns its place", WALKTHROUGH section 8)

- Every block in a prompt has a "sent when" condition and a measured size (table in WALKTHROUGH). Move reads from tool calls into code before the model starts (design 16.6 s -> 12.9 s median, $0.032 -> $0.023). Documentation passages sent only when the turn needs them. Intent merge sees only the latest exchange, never the whole conversation. Last 12 messages, each cut at 3000 chars.
- Tag every input (`<user_message>`), number every step and condition, no bullets, one rule one line; priority ladder prose -> **Note:** -> **IMPORTANT** -> [[CRITICAL]], one rung at a time and only after the rung below failed; change a prompt only with measured runs.
- Models by role: small model for intent/chat/routing/title/early reply, larger for design, `reasoning: low`; no temperature on reasoning models; `effort` is the only knob.
- Rate limit per person in memory (30 turns/min per account+user, never per IP behind a proxy). Stall timeouts and one retry. Content-filter refusal ends politely.
- T: keep tool catalog small, direct tools allowlist, `activeTools`, bound tool outputs, append-only history, compaction at 200k, media eviction only for huge parts, parallel tool calls, per-turn billing.

---

## 5. Engineering discipline rules (T `.cursor/rules/*.mdc`, `.cursor/skills/*`)

### 5.1 Rules (summarised; candidate lines for our CLAUDE.md / AGENTS.md)

Think
- State assumptions. If more than one reading exists, list them and ask. If a simpler approach exists, say so before coding. Name what is unclear and ask.

Simplicity
- Write the minimum code that satisfies the request or approved plan. No features beyond the ask, no abstraction for a single use, no configurability not requested, no error handling for impossible cases. Match an existing module in the owning folder. If it could be a quarter the size with the same behaviour, rewrite it.

Surgical
- Every changed line traces to the request/plan. Match local style. Leave adjacent comments, formatting and working code alone. Mention unrelated dead code, do not delete it. Remove only imports/variables/functions your change made unused.

Goal-driven
- Name the check before claiming success: `1. [step] -> verify: [check]`. Features/fixes get tests at agreed seams. Bugs get a command that fails on the reported symptom before any hypothesis.

Quality / structure (T `code-structure.mdc`, `docs/CODE_STRUCTURE.md`)
- Folder table with an owner per concern; `agent.ts` only wires; no `utils.ts`/`helpers.ts` dump; no second agent class; no controllers layer; barrels per folder with `index.ts`; deep imports only inside a folder.
- Size: prefer <= 250 lines, hard cap 400 for application `.ts`; exempt SKILL.md/references, browser script strings, codegen. Do not split a 30-line helper into its own file; over-cap files shrink on next edit. Median file is about 43 lines.
- Named `export function` over `export const f = () =>`; classes only for DO state or in-memory buffers (`TurnRecord`); no default exports except the Worker entry; factories `createX`; parsers `parseX/isX`; results `{ok:true,...}|{ok:false,error}`; tool `execute` returns `{error}` the model can read, does not throw unless the turn must abort.
- Tests under `tests/` mirroring `src/`, never next to production code. `bun test`, hand-rolled fakes.
- Naming table: files kebab-case, classes Pascal, functions camel verbs, TS constants SCREAMING_SNAKE, tool names and logger/HTTP JSON snake_case, wire field names kept as the producer's (map at the boundary).
- File-top comment says why the file exists; other comments state a constraint (do not await, timeout, fail-closed), not narrate lines.
- Reuse in order: existing module, then the version-matched framework docs' recommended approach, then a new shape only after both are written down as insufficient, with a `Existing module / Framework / Verdict` block.
- Deletion test: if deleting a module makes the same complexity reappear at every caller, keep it; if the complexity vanishes it was a pass-through. A seam needs two real adapters. Size test: could a senior call it overcomplicated?
- Stream hooks do no network; `onStart` fast; persist first then `keepAliveWhile`.
- Product checklist file: read before planning; P0 is must-do; deferred items are not started unless product asks; covered rows are not reopened; after shipping move the row and date it with files named. Dated one-line `activitylog.md` for changes vs structure.
- Never: deploy from the agent (deploys go through the team's bot); commit secrets (`.dev.vars`, local MCP keys); commit catalogs generated from a local MCP server; write tools via a write allowlist.

From C (`CLAUDE.md` "Code"): write the simplest thing a colleague can read once; one module one job (describable without "and"); minimal not terse; name things as you would say them aloud; no speculative structure (no abstraction with one caller); flat over nested (early return, 3 indent levels is a smell); function you can see whole; optimal means right shape not fastest, measure first; type hints everywhere, schemas for anything crossing a boundary; comments only where code cannot say it, lower case, few words, no full stop, none repeating the line; no banners, no emoji, no em dashes anywhere (comments, commits, PRs, docs); no try/except for a failure you have not seen, catch specific; find the caller before deleting (grep code, templates, string event names, routes, i18n keys); reuse the host app's own components before writing; size norm 400 lines, with exceptions each traced and justified; "Priority" ladder for what to trust; `docs/WALKTHROUGH.md` describes code by name and a change to a module's job updates its section in the same change; a `CLAUDE_LEDGER.md` keeps rule history while CLAUDE.md stays short ("grep it before dropping a rule").

### 5.2 Workflow skills (T `.cursor/skills/turtle-*`, mirrored for Claude Code in `.claude/skills/*` as one-line wrappers; CLAUDE.md `@`-includes the three rules)

`turtle-feature` is a router only (trivial escape for typos/one-liners; otherwise read exactly one phase file):

| Phase | Gate (done when) | Notes |
|---|---|---|
| `turtle-grill` (human-invoked, `disable-model-invocation: true`) | every decision in the decision bank answered or struck; a 5-8 line restatement agreed (what the user sees, layer that may change, happy path, failure that matters, in or out of scope) | look facts up in the repo, ask only decisions; A/B options with one recommendation; stop, no plan/code |
| `turtle-plan` (human-invoked) | claims cited (internal path, URL, or `unverified`), contradictions listed, Reuse block filled, plan written in Plan Mode (not pasted in chat) with the test table; user approves | test table is the test contract, no second approval |
| `turtle-build` (human-invoked) | every approved test row green, touched files within size caps, diff contains only planned files; `bun test` + typecheck; docs close (`DOCS_N/A: reason` if none); report on two axes: Standards (quality bar) and Spec (matches plan) plus residual risks | an unplanned behaviour stops the build and returns to grill |
| `turtle-diagnose` (model-invocable) | 1 feedback loop (red-capable command) 2 minimise 3 3-5 ranked falsifiable hypotheses 4 instrument one variable at a time, tagged logs `[DEBUG-id]` 5 fix via TDD at the seam that reaches the bug 6 cleanup (grep tag clean), docs close, name the winning hypothesis | if no seam, say so and stop |
| `turtle-tdd` (model-invocable) | one failing test, minimum code, next row; expected values are literals from the plan, never recomputed; test public seams not private helpers; it must fail for the right reason first | no whole-table-first |
| `turtle-research` | living docs, then framework docs for the installed version (not blogs), then owning-folder pattern, then contradictions; source wins over the understanding doc | large reads delegated to a read-only reporter subagent |
| `turtle-skill-author` | audit / create / convert / migrate for runtime skills, format contract, contract tests | interview on parent, fidelity check on a reporter subagent |

Also: a CLAUDE.md "Cursor to Claude Code" translation table; a checks block with the known-red tests listed so "anything else is yours"; Never list; "Current work" pointer.

### 5.3 Proposed lines for our `CLAUDE.md` / `AGENTS.md`

```
1. Think before coding: state assumptions, list readings, ask. Say if a simpler way exists.
2. Minimum code. No unrequested features, no one-use abstractions, no speculative config, no handling of impossible cases.
3. Surgical diffs. Every changed line traces to the request. Do not reformat or "improve" neighbours. Mention dead code, do not delete it.
4. Name the verifying check before claiming success. Bug = a failing command first.
5. Folder owns concern. No utils.ts / helpers.ts. hub files only wire. Prefer <=250 lines, never >400 (SKILL.md, codegen exempt).
6. Named `export function`; classes only for stateful objects; no default exports except entrypoints.
7. Tests in tests/, mirroring src/. TDD by seam: one red test, minimum green.
8. Reuse order: existing module, then version-matched official docs, then new shape.
9. Code decides steps and validates; the model produces content. Never trust a model-named id: look it up.
10. The agent never mutates app state. It proposes typed ops; the client applies with Undo.
11. Stream hooks never await network. Persist first, flush telemetry after, inside keepAlive.
12. One provider file builds models. No other file names a provider.
13. Every prompt block has a "sent when" rule. Measure tokens/turn before and after.
14. No secrets in repo. Never deploy without being asked. Commits: one change each, `feat:` / `fix:` / `docs:` / `chore:`.
15. Comments: file-top why; later only constraints. No em dashes, no emoji, no banners.
```

---

## 6. What the owner seems to value (inferred)

- Speed, measured: first-token time as a logged step (`s12`), early reply beating the main model, clicks answered in 0 ms by code, 5-8 s turns, medians/p90 from the tracer, ripped out crewai after measuring import time, moved reads into code to cut 4 s. Tokens painted at most every 100 ms in the UI. Timeouts everywhere.
- Minimal code with real structure: median 43-line files, no splitting 30-line helpers, deletion test, "a quarter the size", no abstractions with one caller, reuse the framework and host app first.
- Few comments: the file-top "why" and constraint notes only; lower-case terse comments in C; no banners, emoji or em dashes in any text including commit messages and docs.
- Short commits: `feat:`, `fix:`, `docs:`, `chore:` plus a one-line subject (both `git log`s); one commit per change; do not commit or push unless asked; never deploy from the agent; a branch per ticket or `feat/<slug>`. (Note: arture's own recent commits are looser: "no idea", "...", so the owner would likely welcome this being tightened.)
- Testing discipline: red first and for the right reason; literals as expected values; tests at public seams; known-red tests named in CLAUDE.md; nondeterminism handled with run counts (3 minimum, 10 for a rate); golden snapshots to prove refactors; evals on reference scenarios scored by code; replay cheaply, never re-test what passed because billed turns cost money.
- Verification over assertion: "grounding, the failure mode that already happened", mark UNVERIFIED in the file, check against ground truth not plausible-looking output, "a tool only counts as called if its log line is there".
- Docs that stay true: living-docs table, "update the section in the same change", dated activity log, ledger of rule history, handoff docs per phase, "Priority" ladder that ranks docs last.
- Product feel: the UI is a thing the agent speaks to through typed cards, one question at a time, no free-text boxes, undo for everything, no blank states left to chance, the agent says what it cannot do.
- Privacy/safety by construction: identity from verified session never body, id never reaches the model, scrubbing before prompt or span, read-only tokens until a write is explicitly approved, approval card in front of any outward write.

---

## 7. Recommended shape for our product

1. Agent runtime: separate Cloudflare Worker `agent/` (Think, DO per conversation) beside the Next.js app. Alternative if we avoid CF: AI SDK 7 `streamText` in a Hono route with our own persistence; we lose resumable streams, eviction recovery and WS frames. Decision for the owner. Zod must move to 4 in the agent package (Think peer); Hono routes can keep zod 3 until migrated.
2. Folder map (adapted from T): `agent/src/{index.ts, agent.ts, auth/, turn/, tools/, canvas/ (ops schema, settle, snapshot), skills/ (SKILL.md), mcp/, permissions/, pricing/, moderation/, logging/, history/, model.ts}`, tests in `agent/tests/` mirror.
3. Ledger: Postgres (Drizzle via Hono) as durable history/ACL/stop flag/billing ledger, DO as live cache. Fail closed.
4. Client: `useAgent` + `useAgentChat` (or a thin engine with `send/reset/fetchHistory/resume/stop`) in a `agent-client/` module; Fabric adapter implements `applyOps(ops) -> Inverse` and a `snapshot()`; card renderer reads typed parts; Apply/Undo use the editor's own history stack.
5. First slice: pinned `design-poster` + `brand-kit` + `typography` skills, `get_canvas_state` and `propose_design_ops`, settle checks, card with Apply/Undo, stop, resume, tracing with trace id, `evals/` of 10 reference briefs, billing headers stubbed. Everything else (lazy connectors, early reply, follow-up chips, compaction) after the slice measures green.
6. Budget gates from day one: log tokens in/out/cached per step, assert a prefix size ceiling in a test (system prompt + skill catalog + active tool schemas < N tokens), alarm if per-turn input > threshold.

## 8. Open questions / unverified

- Think 0.17 is marked experimental; private hooks are monkey-patched in T (guarded by a test). Confirm the hooks we need are public before relying on them.
- Client hook signatures above (`useAgentChat` options) are from typings and README, not from a running client; T's real client is a separate repo that I did not read.
- AI SDK 7 and `@ai-sdk/openai` 4 exact APIs for `needsApproval`, `stopWhen`, `experimental_transform` were taken from how T uses them, not re-checked in docs.
- T's `emit_*_card` ships card JSON as text envelopes; whether Think persists typed UI parts better is untested.
- Prompt-cache hit share for the Think agent was never measured by the owner (`UNVERIFIED` in cost-decision doc); we should log `cached_input_tokens` ourselves.
- Pricing/billing peer protocol (headers, 402 codes) is the employer's; we need our own metering design, only the pattern (stamp at send time, fail closed, never absent flags) carries over.
