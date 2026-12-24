import type { Engine } from "@arture/engine";

export function usedFonts(engine: Engine) {
  const out = new Set<string>();
  for (const n of engine.store.all())
    if (n.type === "text") for (const r of n.runs) out.add(r.font);
  return [...out];
}
