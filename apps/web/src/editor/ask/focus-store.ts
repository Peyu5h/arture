import type { Mood } from "@arture/ui/agent";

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
