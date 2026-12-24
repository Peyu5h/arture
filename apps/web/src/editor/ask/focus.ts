import type { Mood } from "@arture/ui/agent";
import { getToolName, type ToolUIPart, type UIMessage } from "ai";
import { z } from "zod";

type Focus = { ids: readonly string[]; working: boolean; mood: Mood };
let state: Focus = { ids: [], working: false, mood: "idle" };
const subs = new Set<() => void>();

// what the agent is up to, shared by its panel, the rail and the canvas
export const agentFocus = {
  get: () => state,
  set(next: Focus) {
    if (
      state.working === next.working &&
      state.mood === next.mood &&
      state.ids.join() === next.ids.join()
    )
      return;
    state = next;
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
  ops: z.array(
    z.object({
      id: z.string().optional(),
      ids: z.array(z.string()).default([]),
      with: z.array(z.string()).default([]),
    }),
  ),
});
const Photo = z.object({ id: z.string(), edit: z.string() });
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
  const photo = Photo.safeParse(p.input);
  const ids = [
    ...(photo.success ? [photo.data.id] : []),
    ...(ops.success
      ? ops.data.ops.flatMap((o) => [o.id ?? [], o.ids, o.with].flat()).map((id) => made[id] ?? id)
      : []),
    ...Object.values(made),
  ];
  return [...new Set(ids)].filter((id) => !id.startsWith("tmp_"));
}
