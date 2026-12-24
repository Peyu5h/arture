import { getToolName, type ToolUIPart, type UIMessage } from "ai";
import { z } from "zod";

type Focus = { ids: readonly string[]; working: boolean };
let state: Focus = { ids: [], working: false };
const subs = new Set<() => void>();

// what the agent is touching, shared by the chat dock and the canvas layer
export const agentFocus = {
  get: () => state,
  set(ids: readonly string[], working: boolean) {
    if (state.working === working && state.ids.join() === ids.join()) return;
    state = { ids, working };
    for (const s of subs) s();
  },
  subscribe(s: () => void) {
    subs.add(s);
    return () => {
      subs.delete(s);
    };
  },
};

const Ops = z.object({
  ops: z.array(z.object({ id: z.string(), with: z.array(z.string()).default([]) })),
});
const Created = z.object({ ids: z.record(z.string(), z.string()) });

// layers the agent made for the current request: its own draft, so it may redo them without
// asking. once the user answers, they are part of the user's design
export function made(messages: readonly UIMessage[]) {
  const ids = new Set<string>();
  for (const m of messages.slice(messages.findLastIndex((x) => x.role === "user") + 1))
    for (const p of m.parts) {
      if (!("toolCallId" in p) || p.state !== "output-available") continue;
      const out = Created.safeParse(p.output);
      if (out.success) for (const id of Object.values(out.data.ids)) ids.add(id);
    }
  return ids;
}

// layers a write step changed: the ops' targets with temp ids swapped for the created ones
export function touched(p: ToolUIPart | UIMessage["parts"][number]): string[] {
  if (!("toolCallId" in p) || getToolName(p as ToolUIPart) === "read_doc") return [];
  const ops = Ops.safeParse(p.input);
  const out = p.state === "output-available" ? Created.safeParse(p.output) : null;
  const made = out?.success ? out.data.ids : {};
  const ids = [
    ...(ops.success
      ? ops.data.ops.flatMap((o) => [o.id, ...o.with]).map((id) => made[id] ?? id)
      : []),
    ...Object.values(made),
  ];
  return [...new Set(ids)].filter((id) => !id.startsWith("tmp_"));
}
