import type { TimelineStore } from "./store";

// the clips asked for, with everything they are grouped with
export function withGroup(store: TimelineStore, ids: readonly string[]) {
  const groups = new Set(ids.flatMap((id) => store.clip(id)?.group ?? []));
  if (!groups.size) return [...ids];
  const rest = [...store.allClips()].filter((c) => c.group && groups.has(c.group));
  return [...new Set([...ids, ...rest.map((c) => c.id)])];
}
