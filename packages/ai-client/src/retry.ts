import type { Engine } from "@arture/engine";
import { isTmpId } from "@arture/schema";

type Op = Record<string, unknown>;
type Made = { name: string; parent: unknown; ok: boolean };
type Memory = { names: Map<string, string>; failed: boolean; slots: Map<string, string> };

const memory = new WeakMap<Engine, Memory>();

// models resend a batch that half worked, and go on using the names they gave. this remembers
// both, so a second try changes the layers it already made and puts the missing ones where they
// belonged, instead of drawing everything twice
export function secondTry(engine: Engine, pageId: string, ids: Record<string, string>) {
  const m = memory.get(engine) ?? { names: new Map(), failed: false, slots: new Map() };
  memory.set(engine, m);
  const made: Made[] = [];
  let failed = false;
  const living = (name: string) => {
    const id = m.names.get(name);
    return id && engine.store.has(id) ? id : undefined;
  };
  return {
    settle(raw: unknown): unknown {
      const op = raw as Op;
      const create = op.op === "create";
      for (const ref of [create ? null : op.id, op.parentId, ...[op.with ?? []].flat()]) {
        if (typeof ref !== "string" || ids[ref] || engine.store.has(ref)) continue;
        const id = living(ref);
        if (id) ids[ref] = id;
      }
      if (!create || typeof op.id !== "string") return op;
      if (op.type === "page") {
        // "create the page" means set up the one that is open
        ids[op.id] = pageId;
        const { x: _, y: __, ...props } = (op.props ?? {}) as Op;
        return { op: "update", id: pageId, props };
      }
      if (!m.failed) return op;
      const old = living(op.id);
      if (old && !Object.values(ids).includes(old) && engine.store.get(old)?.type === op.type) {
        if (isTmpId(op.id)) ids[op.id] = old;
        const { color, ...props } = (op.props ?? {}) as Op;
        if (typeof color === "string" && color.startsWith("#")) props.color = color;
        if (typeof op.text === "string") props.text = op.text;
        return { op: "update", id: old, props };
      }
      const next = living(m.slots.get(op.id) ?? "");
      return next && !op.at ? { ...op, at: { before: next } } : op;
    },
    note(raw: unknown, ok: boolean) {
      const { op, id, parentId } = raw as Op;
      failed ||= !ok;
      if (op !== "create" || typeof id !== "string") return;
      made.push({ name: id, parent: parentId, ok });
      if (ok) m.names.set(id, ids[id] ?? id);
    },
    close() {
      m.failed = failed;
      m.slots.clear();
      made.forEach((x, i) => {
        const next = made.slice(i + 1).find((y) => y.ok && y.parent === x.parent);
        if (!x.ok && next) m.slots.set(x.name, next.name);
      });
    },
  };
}
