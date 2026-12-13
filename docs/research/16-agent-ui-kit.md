# 16. Agent UI kit

Owner review 2026-12-13: the Ask dock read as AI slop (loose gaps, boxes everywhere, a mascot that barely moved). This note sets the target and the component library every agent surface uses (editor dock now; slides, docs, sheets and the landing demo later).

## 1. References (patterns only, no copied code)

| Source | Licence | What we take |
|---|---|---|
| Vercel AI Elements (`vercel/ai-elements`) | Apache-2.0 | Anatomy: Conversation (stick to bottom, jump button), Message (user bubble, unboxed assistant), Reasoning (auto open while streaming, "Thought for Ns" after), ChainOfThought (icon timeline with a connecting rail, active/complete/pending), Tool header with state, Confirmation (request/accepted/rejected), PromptInput (header chips, body, footer tools, submit that turns into stop), Shimmer, Suggestion |
| `use-stick-to-bottom` (StackBlitz) | MIT | the scroll behaviour itself, as a dependency |
| prompt-kit, assistant-ui | MIT | dense composer, scroll anchoring, message actions on hover |
| Cursor, v0, Lovable, Claude (products, looked at, not copied) | n/a | density: 13px, 4 to 8px gaps inside a turn, one quiet status line, work folded by default, cards only when the user must act |

## 2. Rules

1. Density. Turn gap 16px, inside a turn 6px, card padding 10px, row height 26px. Nothing taller than its content; the empty state sits at the top, never pushed to the bottom with a void above it.
2. Only three surfaces: plain rows (steps, replies), the user bubble, and cards for things the user must act on (questions, approvals) plus the plan. Hairlines, radius 10, no shadows except the composer (one `shadow-sm` lift, the single exception).
3. Ink first. The vermilion accent appears only on the mascot's beret and the selection; buttons that act are ink (`bg-fg text-bg`).
4. Motion (all spring or 120/180/260ms, `motion` library, reduced motion keeps opacity only):
   - message and card enter: opacity 0 → 1, y 6 → 0, spring 500/38
   - steps enter staggered 40ms; active step label shimmers and its icon ring spins
   - collapse and expand: height spring, chevron rotates
   - check marks draw (path length 0 → 1, 260ms) when a step completes
   - status text cross-fades between states
   - submit button morphs to stop with a spinning ring while running
5. Mascot is alive in every state: idle float and blink, eyes follow the pointer, looks at the composer while the user types, tilts its beret while thinking, leans toward the canvas while editing, tilts and bounces once when asking, hops when done, droops when offline; squishes on hover.

## 3. Components (`packages/ui/src/agent`, presentational, no AI SDK types)

| Component | Props in short |
|---|---|
| `Mascot` | `mood` (idle, typing, thinking, working, asking, happy, sad), `size`; pupils follow the pointer |
| `Shimmer` | children, `active` |
| `Conversation`, `Pending` | stick to bottom with a scroll-to-latest button; the label before the first token |
| `UserBubble`, `AssistantTurn`, `Response` | text, `streaming` (caret) |
| `Steps`, `Spinner`, `DrawnCheck` | summary line, rows with `icon`, `label`, `detail`, `status`, hover `action`, raw `details`; no icon circles, status sits on the right |
| `PlanCard` | title, steps, done (thin progress bar) |
| `QuestionCard` | questions one at a time (one, many, date, color, text), numbered options with 1 to 9 keys, `answers` turn it into a summary, `onAnswer` |
| `ConfirmCard` | title, summary, before and after slots, approve and reject |
| `PromptInput`, `ContextChip` | value, chips, `running` (send turns to stop), `hint`, focus callback for the typing mood |
| `Starters` | greeting, a tight list of starter rows and quick command chips |

The editor dock (`apps/web/src/editor/ask`) only maps chat parts to these. `/app/_design/agent` shows every component in every state for visual review and screenshots.
