import { applyOps, type Engine, outline } from "@arture/engine";
import { OpBatch } from "@arture/schema";

// the browser side of the agent's tools; results go back to the model, so errors are readable text
export function runTool(engine: Engine, pageId: string, name: string, input: unknown) {
  if (name === "read_doc") {
    const page = engine.store.get(pageId);
    if (!page) return { ok: false as const, error: "no page is open" };
    return { pageId, page: { w: page.w, h: page.h }, items: outline(engine.store, pageId) };
  }
  if (name === "apply_ops") {
    const batch = OpBatch.safeParse(input);
    if (!batch.success) return { ok: false as const, error: batch.error.message };
    const r = applyOps(engine, batch.data, { origin: "ai" });
    const created = Object.values(r.ids);
    if (created.length) engine.select(created);
    return { ok: r.errors.length === 0, applied: r.applied, ids: r.ids, errors: r.errors };
  }
  return { ok: false as const, error: `unknown tool ${name}` };
}
