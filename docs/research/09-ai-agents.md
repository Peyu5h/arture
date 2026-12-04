# 09 - AI Agent Layer: Research and Recommended Architecture

Date: 2026-12-05. Versions from `npm view` today. Prices are list prices from memory/vendor pages and MUST be re-verified before budgeting (Azure's pricing page renders blank prices to scrapers; use the Azure Retail Prices API). Items marked (unverified) could not be confirmed from a primary source.

## 0. TL;DR

- Primary stack: **AI SDK 7 (`ai`) as the model/tool/UI-stream layer, hosted on Cloudflare Agents SDK (`agents`) + `@cloudflare/think`** (one Durable Object per document/chat session, WebSocket, SQLite history, resumable streams, approvals, scheduling, MCP). Frontend: Next.js keeps rendering; `useAgentChat` (from `@cloudflare/ai-chat/react`) gives the same `UIMessage` parts as `useChat`.
- The **browser owns the scene graph**. Document edits are **client-side tools** (`apply_ops`, `snapshot`) executed optimistically, pushed on an undo stack, result returned to the DO. The DO never needs a copy of the canvas except a cheap summary.
- Default model: **gpt-5-nano for routing, gpt-5-mini for the work loop**, escalate to a big model only on explicit "Pro" or after repeated critique failure. Vision critique with mini at `detail: low`.
- BYO subscription: ship **BYOK (OpenRouter / Azure / OpenAI / Anthropic keys)** for web; **ACP over stdio + Ollama** for a later Tauri/Electron desktop build. Do not proxy consumer Claude/ChatGPT subscriptions from a hosted web app.
- Caveat: `@cloudflare/think` is 0.x and flagged experimental. Keep the tool/skill/prompt code in plain AI SDK shapes so a fallback to `ToolLoopAgent` in a Hono route is a one-file swap.

## 1. Framework comparison (verified versions)

| Stack | Version | Fit | Notes |
|---|---|---|---|
| `agents` (Cloudflare Agents SDK) | 0.35.0 | Best for stateful, realtime, long-lived chat | Agent = Durable Object: SQLite, WebSocket, `setState` sync to `useAgent`, `schedule()`/cron, MCP client+server (`McpAgent`), Workflows, email, hibernation (idle = free). |
| `@cloudflare/think` | 0.25.0 | Batteries-included chat agent base class | Extend `Think`, implement `getModel()`; gives agent loop, persistence, streaming, client tools, stream resumption, `getTools()`, `getSystemPrompt()`, `getSkills()` (on-demand Agent Skills), sub-agents (`chat()`, `agentTool()`), `getScheduledTasks()`, sessions+compaction, `runTurn({mode:'submit', idempotencyKey})`, tracing spans (invoke_agent, chat, execute_tool, tool_approval). Experimental. |
| `@cloudflare/ai-chat` | 0.12.4 | `AIChatAgent` + `useAgentChat` | Lower-level than Think; resumable streams, message persistence, tool approval. Use if Think proves too opinionated. |
| `ai` (AI SDK) | 7.1.0 | Model/tool/stream primitives | `ToolLoopAgent`, `streamText`, `toolApproval` (v7 replaces `needsApproval`; per-tool `'user-approval'` or a fn returning undefined/`'user-approval'`), UI message stream, typed data parts, `Chat` class. |
| `@ai-sdk/react` | 4.0.195 | `useChat`, `addToolApprovalResponse`, `lastAssistantMessageIsCompleteWithApprovalResponses` | |
| `@ai-sdk/azure` / `openai` / `google` / `anthropic` / `mcp` | 4.0.137 / 4.0.129 / 4.0.132 / 4.0.114 / 2.0.110 | Providers | `@openrouter/ai-sdk-provider` 3.1.0. |
| `workflow` (Vercel Workflow) | 5.9.0 | Durable steps on Vercel | Good if hosting on Vercel; duplicates CF Workflows. |
| `eve` | 1.9.0 | Vercel's filesystem-first durable agent framework (sessions, skills, sandboxes, evals, Agent Runs) | Strong if all-in on Vercel; couples to their runtime. Not chosen: we want DO-per-document + WebSocket. |
| `@mastra/core` | 1.87.0 | TS agent/workflow/memory/evals/RAG framework | Good batteries (memory, evals, tracing); heavier; its own runtime concepts. Runs on Workers with caveats. |
| `@langchain/langgraph` | 1.7.7 | Graph state machines, checkpointers | Overkill for a single tool loop; useful only for explicit multi-agent DAGs. |
| `@openai/agents` | 0.23.1 | OpenAI Agents SDK (TS): handoffs, guardrails, tracing, realtime | Fine with Azure OpenAI; vendor-leaning; no UI stream protocol. |
| `@anthropic-ai/claude-agent-sdk` | 0.3.337 | Claude Code as a library (file/bash tools, subagents, skills, MCP) | Built for coding agents with a sandbox/FS. API-key use is fine; subscription use is not (see section 4). Not for a canvas editor. |

### Recommendation

Cloudflare Agents + Think + AI SDK 7. Reasons: owner already runs it and likes it; DO gives per-document serialized state, WebSocket, hibernation (cost ~0 idle), resumable streams (reconnect mid-generation without losing tokens), durable scheduling, native HITL, and MCP both directions. Next.js app stays on Vercel/Docker; the agent is a separate Worker (`apps/agent`) reached via `routeAgentRequest` over WSS. Auth: sign a short-lived JWT in Next, verify in the Worker `onBeforeConnect`.

Costs/limits (verify; CF pricing moves): Workers Paid $5/mo base; DO billed on requests + wall-clock duration (hibernated WebSockets do not bill duration) + SQLite rows read/written/storage; DO SQLite 10 GB per object, 128 MB memory per isolate, 30 s CPU per request default (configurable higher). Workers AI is neuron-billed with a free daily allotment; it is a legit cheap tier for classification/embeddings (`@cf/baai/bge-*`), not for the main loop. AI Gateway (free) in front of Azure/OpenAI gives logging, caching, rate limits, fallbacks.

### Architecture

```
 Browser (Next.js app)                         Cloudflare
 +---------------------------------+          +--------------------------------------------+
 | Canvas/Slides/Docs engine       |          | Worker: routeAgentRequest + JWT auth       |
 |  scene graph (source of truth)  |          |   |                                        |
 |  OpTransaction applier + undo   |          |   v                                        |
 |  snapshot renderer (PNG)        |  WSS     | DesignAgent extends Think  (1 DO / doc)    |
 | useAgentChat (UIMessage parts)  |<-------->|  - SQLite: messages, plans, op log,        |
 |  chat UI: tool cards, approvals |          |    brand-kit cache, usage meter            |
 | client tools:                   |          |  - router (nano) -> planner/worker (mini)  |
 |   apply_ops, snapshot, select   |          |  - server tools: search_assets, templates, |
 +---------------------------------+          |    brand_kit, gen_image, web/MCP           |
        ^ REST (Hono): assets,               |  - skills (SKILL.md) via getSkills()       |
        | projects, billing                  |  - schedule(), Workflows (bulk/export)     |
        |                                    +---------+-------------+--------------------+
   Next.js / Hono / Postgres+pgvector                  |             |
                                              AI Gateway -> Azure OpenAI / OpenRouter / Gemini
                                                          Vectorize or pgvector (templates/icons)
                                                          R2 (snapshots, generated images)
                                                          Langfuse/OTel (traces)
 External agents (Claude, Cursor) --MCP (streamable HTTP, OAuth)--> McpAgent worker --> same DO op log
```

### Live tool-call streaming to frontend

AI SDK UI message stream; every assistant `UIMessage.parts[]` entry is one of:
- `text`, `reasoning` - stream tokens.
- `tool-<name>` with `state`: `input-streaming` (partial args stream; render "placing 3 shapes..." live) -> `input-available` -> `approval-requested` -> `approval-responded` -> `output-available | output-error | output-denied`.
- `data-<name>` typed data parts: `data-plan` (steps + status, reconcilable by `id`), `data-opsApplied` (txId for undo chip), `data-usage` (transient), `data-suggestions`.
- `file` (generated images), `source-url`.
Client tools: server emits `tool-apply_ops` in `input-available`; the client's `onToolCall` executes against the scene graph and calls `addToolOutput`; with `sendAutomaticallyWhen` the loop continues. In Think this is the "client tools" flow over the WebSocket. Optimism: apply ops on `input-available` (don't wait for server ack); undo on `output-denied` or user click.

## 2. Model strategy

### Price table ($ / 1M tokens, input / cached input / output; list, verify)

| Model | In | Cached | Out | Vision | Strict structured out | Role |
|---|---|---|---|---|---|---|
| Azure gpt-5-nano | 0.05 | 0.005 | 0.40 | yes | yes | intent/route, rewrite, tags, summaries |
| Azure gpt-5-mini | 0.25 | 0.025 | 2.00 | yes | yes | **default agent loop**, planner, critique |
| Azure gpt-4.1-nano | 0.10 | 0.025 | 0.40 | yes | yes | fallback non-reasoning fast path |
| Azure gpt-4.1-mini | 0.40 | 0.10 | 1.60 | yes | yes | non-reasoning when latency > quality |
| Azure o4-mini | 1.10 | 0.275 | 4.40 | yes | yes | hard layout reasoning (rare) |
| Azure gpt-5 (full) | 1.25 | 0.125 | 10 | yes | yes | "Pro" tier / escalation only |
| gpt-image-1-mini / gpt-image-1 | image tokens | | | | | image generation; mini ~ cents per image at low quality (verify) |
| Gemini 2.5 Flash-Lite | 0.10 | 0.025 | 0.40 | yes | yes | cheapest vision critic, long context |
| Gemini 2.5 Flash | 0.30 | 0.075 | 2.50 | yes | yes | alternate worker; free tier for dev |
| Claude Haiku 4.5 | 1.00 | 0.10 | 5.00 | yes | tools only | best tool-use polish at the cheap end |
| DeepSeek V3.x | ~0.28 | ~0.028 | ~0.42 | no | json mode | bulk text generation (copy), not vision |
| Groq / Cerebras (gpt-oss-120b, Llama 4 etc.) | ~0.1-0.6 | n/a | ~0.4-1 | some | varies | sub-second "instant feedback" tier |
| Workers AI (Llama/Qwen/gpt-oss, bge embeddings) | neuron-billed | | | | | embeddings, tiny classifiers, free daily quota |
| OpenRouter | provider price +~5% fee; BYOK first 1M req/mo free (verify) | | | | | one key for everything, fallback routing, user BYOK |

Azure notes: Global Standard deployments are cheapest; Data Zone costs ~10% more; Batch API = 50% off (non-urgent: template tagging, embeddings backfill, eval runs); Provisioned (PTU) not worth it at this scale. Newer minis (gpt-5.x-mini) may exist in the owner's catalog; swap by changing one config line - do not hardcode model ids in code, use role names.

### Routing plan

```
user msg --> [L0 rules: slash cmd, regex "undo", "make it bigger" -> deterministic op, 0 tokens]
         --> [L1 nano: classify {chat|edit_small|edit_large|generate_design|critique|image|question}
                       + extract targets, uses structured output, ~300 tok, <400ms]
             chat/question .......... nano (stream)
             edit_small ............. mini, 1-2 tool calls, no planning, reasoning=minimal
             edit_large/generate .... mini planner (reasoning=low) -> N workers (mini, parallel sections)
             critique loop .......... mini vision @ low detail, max 2 iterations, only if user opted in or "generate_design"
             image .................. gpt-image-1-mini (draft) -> upscale/regen on user click
             escalation ............. gpt-5 / o4-mini only if (a) critique score < threshold twice, (b) user "Pro" toggle
```
Config as role map in KV/env: `{router:'azure:gpt-5-nano', worker:'azure:gpt-5-mini', critic:'google:gemini-2.5-flash-lite', pro:'azure:gpt-5', fast:'groq:gpt-oss-120b'}`; users with BYOK override roles. Fallback chain via AI Gateway/OpenRouter on 429/5xx.

### Caching plan

1. **Prompt cache layout** (Azure/OpenAI auto-cache prefixes >=1024 tokens, ~90% off on 5-series; Anthropic needs explicit `cache_control`; Gemini implicit): order = [system prompt (static) | tool schemas (static, sorted, never reordered) | skill index (static) | brand kit (per-workspace, changes rarely) | doc summary | conversation | volatile (selection, timestamp, snapshot)]. Never put timestamps/IDs before the volatile tail. Set `prompt_cache_key` = workspaceId to improve routing hits. Keep tool list constant per mode; lazy-load skill bodies via a `load_skill` tool rather than changing the tool list.
2. **Compaction**: Think sessions+compaction; summarize at ~60% of window with nano; keep op log out of context (reference by txId).
3. **Response cache (KV/DO SQLite)**: key = hash(role, normalized prompt, brand kit version, doc type) for idempotent things (template suggestions, palette generation, copy for a given brief). TTL 7d.
4. **Semantic cache**: embed the prompt (bge-small on Workers AI), Vectorize lookup, threshold >=0.93, only for stateless intents (palette, font pairing, "ideas for X"). Never for edits.
5. **Snapshots**: downscale to 768-1024px JPEG q70, `detail: low` (~85 tokens/tile on OpenAI vision; verify), skip critique if ops diff is trivial.
6. **Batching**: Azure Batch (50% off) for template tagging/embeddings/evals; AI Gateway request dedupe.
7. **Token budgets**: per-turn max steps (8 edit, 20 generate), max output tokens, reasoning effort `minimal|low` default, hard stop on spend; show estimated cost chip in Pro mode.
8. **Metering/limits**: DO SQLite `usage(user, ts, role, model, in, cached, out, usd)` from `onFinish` usage; roll up to Postgres nightly; plan quotas (e.g. free = 50 agent turns/day on nano+mini, no vision loop; pro = more + escalation). Enforce in `onBeforeChat` -> reject with typed `data-quota` part. Rate limit per user by CF rate-limit binding.

## 3. Bring-your-own-subscription / agent matrix

| Option | Web app feasible? | Desktop (Tauri/Electron) feasible? | Effort | ToS risk |
|---|---|---|---|---|
| **BYOK (OpenAI/Azure/Anthropic/Gemini API keys)** | Yes: encrypt key server-side (or keep client-only, call from browser if CORS allows) | Yes | Low | None. Recommended. |
| **OpenRouter (BYOK or user OAuth PKCE)** | Yes: OAuth PKCE gives user their own key; they pay | Yes | Low | None. Best "bring your own billing" for web. |
| **Ollama / LM Studio (local)** | Partly: browser -> `http://localhost:11434` needs `OLLAMA_ORIGINS` and HTTPS mixed-content exemptions (localhost is allowed in Chrome; Safari blocks) | Yes, trivially | Low | None. Weak tool calling on small models; vision needs llava/qwen-vl class. |
| **ACP (Agent Client Protocol, Zed)** JSON-RPC over stdio; `@agentclientprotocol/sdk` 2.12.1 | No (browser cannot spawn processes). Needs local bridge (a small `npx` daemon exposing WS on localhost) | Yes: spawn the agent, speak ACP (initialize, session/new, session/prompt, session/update streaming, permission requests, fs/terminal callbacks, MCP servers passed to the agent) | Medium-High | Depends on the underlying agent's auth (below). |
| ACP adapters: Gemini CLI (native ACP), Claude Code (`@zed-industries/claude-code-acp` 0.16.2, wraps Claude Agent SDK), Codex (`codex-acp` adapter), Cursor (community `cursor-agent-acp`; reported ACP Registry listing in 2026 - unverified) | Same as above | Same | Medium | See rows below. ACP is designed for code editors (fs/terminal); for a design app, expose our tools to the agent via **MCP** and treat ACP only as transport/UI streaming. |
| **Claude Code / Claude Agent SDK with Pro/Max login** | No | Technically yes (spawn `claude`, user logs in themselves) | Low-Med | **High.** Anthropic's consumer terms (clarified Feb 2026; enforced Apr 2026) bar using Free/Pro/Max OAuth tokens in other products/tools incl. the Agent SDK; third-party harnesses (OpenClaw etc.) were cut from subscription limits; press reports a later partial reinstatement with a separate monthly "Agent SDK credit" (date/terms unverified). Safe pattern: the **user runs their own `claude` CLI and connects it to us as an MCP client**; we never touch their token. Commercial products must use API keys. |
| **OpenAI Codex CLI / SDK with ChatGPT sign-in** | No | Yes: `codex` supports "Sign in with ChatGPT" for its own CLI; `@openai/codex` 0.174.0 | Medium | Medium. Sanctioned for Codex itself; embedding the token in our product/relay is not documented as permitted (unverified). Use via MCP-into-Codex rather than extracting tokens. |
| **Gemini CLI (Google login free tier)** | No | Yes (`@google/gemini-cli` 0.72.0, native ACP) | Medium | Medium. Free tier limits and Google's terms on using CLI OAuth outside the CLI are strict; spawn the official CLI, don't reuse tokens. |
| **GitHub Copilot** | No | Copilot CLI / Language Server exist; no public API for third-party apps to use subscription inference; Copilot-as-ACP-agent reported (unverified) | High | High for token reuse; OK only if via official CLI. Skip. |
| **OpenClaw** | Self-hosted open-source personal agent/"harness" (gateway + messaging channels + skills) popular in 2026; it became the poster child of subscription-token harnesses blocked by Anthropic. Treat as an MCP client or a skill consumer, not a dependency. | Possible as external agent calling our MCP server | Low (via MCP) | Inherits its user's provider ToS. |
| **Our product as MCP server** (section 6) | Yes (remote streamable HTTP + OAuth) | Yes (stdio) | Medium | None. This is the real "bring your own agent": Claude Desktop/Code, Cursor, Codex, Gemini CLI all consume MCP using their own subscriptions, billed to the user, risk on them. |

Conclusion: web = BYOK + OpenRouter OAuth + our MCP server. Desktop later = add ACP client (spawn user-installed CLIs) + Ollama. Never ship or store anyone's consumer-subscription OAuth token.

## 4. Making the design agent good (non-deterministic, taste-aware)

Loop: **plan -> act -> observe -> critique -> revise** (bounded).
1. `route` (nano) -> `plan` (mini, structured: sections, hierarchy, palette from brand kit, type scale) emitted as `data-plan` so user sees it instantly (stream the plan first = perceived latency win).
2. `act`: worker calls `apply_ops` in coarse batches per section (stream partial tool input so shapes appear while generating).
3. `observe`: client renders PNG via `snapshot` tool (offscreen render of artboard) + returns a compact scene outline (ids, bbox, text, z), flagged overlaps/overflow/contrast failures computed deterministically (cheap, no LLM).
4. `critique`: vision model gets PNG + rubric (alignment, hierarchy, contrast, whitespace, brand adherence, text overflow) -> structured `{score, issues:[{nodeId, kind, fix}]}`; revise if score < 7, max 2 rounds. Deterministic linters first; LLM critique only for what linters can't see.
5. Variants: for "design me X", fire 3-4 workers in parallel at different seeds/temperature and style directions (`style_hint` from distinct template clusters), render thumbnails, mini-judge ranks, user picks; unpicked variants are discarded (cost ~4x mini = still cents). Note GPT-5-class reasoning models ignore `temperature`/`seed`; vary via style directive, retrieved templates, and `reasoning effort`, not temperature. Use temp 0.7-1.0 on 4.1-class/Gemini for copy.

### Tool design: few coarse tools + typed ops (not 40 fine tools)

Fewer tools = smaller cached prefix, fewer wrong picks. One mutation tool carrying a discriminated union of ops; one read tool; one render tool.

```ts
// Ops: coordinates avoided via layout primitives
const Id = z.string();
const Len = z.union([z.number(), z.enum(['hug','fill']), z.string().regex(/^\d+%$/)]);
export const Op = z.discriminatedUnion('op', [
  z.object({ op: z.literal('add_frame'), id: Id, parent: Id.optional(), name: z.string(),
    layout: z.object({ mode: z.enum(['row','col','grid','stack']), gap: z.number().default(16),
      padding: z.number().default(24), align: z.enum(['start','center','end','stretch']).default('start'),
      cols: z.number().optional() }), w: Len.optional(), h: Len.optional(),
    fill: z.string().optional() /* token: brand.primary | #hex */ }),
  z.object({ op: z.literal('add_text'), id: Id, parent: Id, text: z.string(),
    style: z.enum(['display','h1','h2','body','caption','button']), color: z.string().optional() }),
  z.object({ op: z.literal('add_image'), id: Id, parent: Id, assetId: Id.optional(), prompt: z.string().optional(),
    fit: z.enum(['cover','contain']).default('cover') }),
  z.object({ op: z.literal('add_shape'), id: Id, parent: Id, kind: z.enum(['rect','ellipse','line','icon']), icon: z.string().optional() }),
  z.object({ op: z.literal('update'), id: Id, patch: z.record(z.any()) }),       // JSON-merge-patch on node props
  z.object({ op: z.literal('move'), id: Id, parent: Id, index: z.number().optional() }),
  z.object({ op: z.literal('delete'), id: Id }),
  z.object({ op: z.literal('apply_template'), templateId: Id, slots: z.record(z.string()).optional() }),
]);
export const apply_ops = tool({            // CLIENT tool: no execute on server
  description: 'Apply a batch of edits to the document as one undoable transaction.',
  inputSchema: z.object({ label: z.string(), ops: z.array(Op).max(60) }),
});
// client returns: { txId, applied: n, errors: [{index, message}], outline }
```

```ts
export const read_doc = tool({             // client tool; cheap outline, never full JSON
  description: 'Read scene outline or specific nodes.',
  inputSchema: z.object({ ids: z.array(Id).optional(), depth: z.number().default(2), include: z.array(z.enum(['style','text','layout'])).default([]) }),
});
export const snapshot = tool({             // client tool -> returns image part (+ lint findings)
  description: 'Render artboard to PNG for visual critique.',
  inputSchema: z.object({ target: Id.optional(), maxPx: z.number().default(1024) }),
});
```

```ts
export const search_assets = tool({        // server tool
  description: 'Semantic search over templates, icons, photos, fonts.',
  inputSchema: z.object({ kind: z.enum(['template','icon','photo','font','palette']), query: z.string(), limit: z.number().max(8).default(5),
    filters: z.object({ aspect: z.string().optional(), style: z.string().optional() }).optional() }),
  execute: async (a, { experimental_context }) => /* embed -> Vectorize/pgvector -> [{id, thumbUrl, tags}] */ [],
});
export const brand_kit = tool({
  description: 'Get or update workspace brand kit (colors, fonts, logo, voice).',
  inputSchema: z.object({ action: z.enum(['get','set']), patch: z.record(z.any()).optional() }),
  // 'set' requires approval via toolApproval
});
export const generate_image = tool({
  description: 'Generate an image asset (draft quality by default).',
  inputSchema: z.object({ prompt: z.string(), size: z.enum(['1:1','16:9','9:16','4:3']), quality: z.enum(['draft','final']).default('draft') }),
});
export const load_skill = tool({ description: 'Load full SKILL.md instructions by name.', inputSchema: z.object({ name: z.string() }) });
export const ask_user = tool({             // generative-UI choice card; client tool
  description: 'Ask a multiple choice question.', inputSchema: z.object({ question: z.string(), options: z.array(z.object({ id: z.string(), label: z.string(), preview: z.string().optional() })).max(6) }) });
```

Approval policy via `toolApproval`: auto for `apply_ops` with <=N nodes and no deletes; `'user-approval'` for `delete`, bulk (> 30 nodes), `brand_kit set`, `generate_image` final quality, publish/export/paid actions.

Layout primitives: ops speak auto-layout/grid/stack and size tokens; the client layout engine resolves pixels. Model never emits x/y except for explicit `absolute` escape hatch. Provide type-scale and spacing tokens (4/8 grid), brand color tokens, contrast-safe text color auto (`color:'auto'`).

Skills (SKILL.md progressive disclosure): system prompt carries only a ~30-token-per-skill index (name + one-line trigger). `load_skill` (or Think `getSkills()`) pulls the body when needed. Seed skills: `poster-layout`, `social-carousel`, `pitch-slide`, `data-table`, `brand-apply`, `critique-rubric`, `resize-magic`. Store as files in repo + user-defined skills in DO SQLite.

Retrieval: embed template/icon/photo metadata (caption by nano in batch) with `text-embedding-3-small` (Azure, $0.02/M) or `bge-m3` (Workers AI). pgvector if already on Postgres (simpler joins, filters); Vectorize if everything lives on CF. Use retrieved template as a structural seed ("fill slots") instead of generating from scratch: biggest quality + cost win.

Brand kit memory: structured record (colors with roles, fonts, logo asset, tone, do/don't) in Postgres, mirrored in DO; injected after static prefix. Plus episodic memory: nano-extracted preferences ("user dislikes gradients") stored as short facts, top-k retrieved. Always user-visible/editable.

Evals: golden prompt set (50-100 across doc types) -> run agent headless (Think `runTurn` + a headless scene graph in Node) -> render PNG (Skia/resvg/Playwright) -> deterministic checks (overflow, overlap, contrast, brand colors used) + LLM-judge on PNG (pairwise vs baseline, position-swapped) -> regression gate in CI via Braintrust (`braintrust` 4.0.0) or Langfuse datasets. Track cost/latency per turn alongside score.

Tracing: AI SDK `experimental_telemetry` -> OpenTelemetry -> Langfuse (`langfuse` 3.39.2, self-hostable, cheap) or Braintrust; Think already emits spans to Workers Observability. Log op batches, critique scores, user accept/undo (undo rate = best online quality metric).

Guardrails: Zod-validate every op (reject + return errors to model, it self-corrects); cap ops/turn; id allowlist (can only touch existing nodes); prompt-injection hygiene (text from images/web/MCP is data - tag as untrusted, no tool escalation from it); moderation on image prompts (Azure content filter); PII redaction in traces; spend circuit breaker.

## 5. Generative UI in chat

Render by `part.type`; keep components small and keyed by `toolCallId`.
- **Tool step list**: collapsed "Edited 12 layers - Undo" chips from `tool-apply_ops` + `data-opsApplied`; spinner while `input-streaming`; error state with retry.
- **Plan card**: `data-plan` steps with live check marks (reconciled by id).
- **Inline choices**: `ask_user` client tool -> option cards with thumbnails; answer = tool output (loop resumes).
- **Approval card**: `approval-requested` -> summary + diff preview (before/after thumbnails) + Approve/Deny; `approval-responded` states; Think adds `approvalSummary`/`approvalRisk` descriptor.
- **Variants grid**: 4 thumbnails, "Use this" applies that variant's op batch.
- **Apply/Undo/Redo chips**, "Revert to before this message", hover = highlight touched nodes on canvas.
- **Suggestions** (`data-suggestions`) as follow-up chips; existing `predefined-prompts` component fits.
- Stop button = `stop()` (abort), resume via resumable stream on reconnect; editing a previous user message = branch (regenerate).
References: AI Elements (`ai-elements` 1.9.1; shadcn-based Conversation, Message, Tool, Reasoning, PromptInput, Confirmation components - matches existing `components/ai-elements`), assistant-ui (`@assistant-ui/react` 0.15.38, strong tool-UI registry), CopilotKit (1.91.0; AG-UI protocol, shared state/gen-UI; heavier, own runtime), Cloudflare `agents-starter` (reference for useAgentChat + approvals). Pick AI Elements to stay native to AI SDK parts.

## 6. MCP

- **Serve**: `McpAgent` (agents pkg) / `@modelcontextprotocol/sdk` 1.32.2, streamable HTTP + OAuth (workers-oauth-provider, or reuse app auth). Tools mirror the agent: `list_projects`, `open_doc`, `read_doc`, `apply_ops`, `search_assets`, `render_snapshot` (returns image content), `export`. Because the browser owns the scene graph, MCP edits go to the DO op log -> pushed to the open editor over the same WebSocket (`setState`/broadcast) and applied with the same undo stack; with no open editor, apply on a server-side headless doc (Yjs/CRDT or op-log replay) - pick op-log-first, CRDT later. Resource: `brand://kit`, prompts for skills. Same Zod `Op` schema = one source of truth.
- **Consume**: `@ai-sdk/mcp` `createMCPClient` or Think/Agents `addMcpServer`. Lazy: do not put third-party tool schemas in the prefix; expose a single `use_integration(name, intent)` tool (or a tool-search step) that connects Unsplash/Figma/Notion MCP on demand, filters tools, and runs. Keep OAuth per user, approvals on writes, treat outputs as untrusted.

## 7. Packages

```
Worker (apps/agent):  agents@0.35.0  @cloudflare/think@0.25.0  @cloudflare/ai-chat@0.12.4  ai@7.1.0
  @ai-sdk/azure@4.0.137  @ai-sdk/google@4.0.132  @openrouter/ai-sdk-provider@3.1.0  @ai-sdk/mcp@2.0.110
  @modelcontextprotocol/sdk@1.32.2  zod@4.6.7  workers-ai-provider  wrangler
Web (Next):           @ai-sdk/react@4.0.195  ai@7.1.0  @cloudflare/ai-chat (react entry)  agents (useAgent)  ai-elements@1.9.1
Observability/evals:  langfuse@3.39.2 or braintrust@4.0.0, @opentelemetry/*
Desktop later:        @agentclientprotocol/sdk@2.12.1, @tauri-apps/api, ollama-ai-provider
Fallback only:        workflow@5.9.0 (Vercel) if hosting agent in Next/Hono
Not adopting:         @mastra/core, @langchain/langgraph, @openai/agents, eve, @anthropic-ai/claude-agent-sdk, copilotkit
```
Note zod 4 vs project's current zod: check; AI SDK 7 supports zod 3.25+/4.

## 8. Phased rollout

- **P0 (1 wk)**: Worker + `DesignAgent extends Think`, auth JWT, `useAgentChat` in existing panel, nano router + mini worker via Azure through AI Gateway, streaming text/reasoning, stop/resume, usage meter + daily quota. Kill deterministic agent behind a flag.
- **P1 (2 wk)**: `apply_ops`/`read_doc` client tools with optimistic apply + undo stack + tool step UI; layout primitives in canvas engine; Zod op validation + self-correction; approvals for delete/bulk.
- **P2 (2 wk)**: `snapshot` + deterministic linters + vision critique loop (opt-in), `data-plan` card, `ask_user` cards, brand kit tool + memory, `search_assets` (embeddings, pgvector/Vectorize), template-seeded generation, image gen.
- **P3 (2 wk)**: skills (SKILL.md + `load_skill`), 4-variant parallel generation + judge, semantic/response caches, prompt-cache tuning, Langfuse tracing, golden-set eval in CI.
- **P4**: MCP server (remote) for Claude/Cursor; lazy MCP client integrations; BYOK + OpenRouter OAuth; role overrides per workspace.
- **P5 (desktop)**: Tauri shell, ACP client to spawn user-installed Gemini CLI/Codex/Claude Code with our MCP injected, Ollama provider. Revisit subscription policies before shipping anything touching consumer OAuth.
- Other editors (slides/docs/sheets/video/site): same agent, per-doc-type `Op` unions + skills; one DO class per doc type sharing base.

## 9. Risks

Think is experimental (pin versions, wrap behind interface); GPT-5 reasoning models are slower than 4.1 (use `minimal` effort and stream plan first; Groq/Cerebras `fast` role for instant acks); client-tool round trips add latency (batch ops, 60/call); ToS churn on subscriptions (stay API-key/MCP only); price table drift (re-verify monthly, role-map config).

Sources: Cloudflare Think docs (developers.cloudflare.com/agents/api-reference/think/, /harnesses/think/actions/), Agents SDK v0.14.0 changelog, AI SDK docs (tool approvals, ToolLoopAgent, v7 migration guide: needsApproval -> toolApproval), zed.dev/acp, Anthropic third-party harness coverage (The Register 2026-02-20, VentureBeat, InfoWorld), npm registry.
