import type { Engine } from "@arture/engine";
import { isTmpId } from "@arture/schema";

type Op = Record<string, unknown>;
type Made = { name: string; parent: unknown; ok: boolean };
type Memory = { names: Map<string, string>; failed: boolean; slots: Map<string, string> };

const memory = new WeakMap<Engine, Memory>();
const living = (engine: Engine, name: string) => {
  const id = memory.get(engine)?.names.get(name);
  return id && engine.store.has(id) ? id : miscopied(engine, name);
};

// an id is twelve letters of chance, so one with a few wrong or missing can only mean one layer
function miscopied(engine: Engine, name: string) {
  if (!/^[\w-]{8,13}$/.test(name) || isTmpId(name)) return undefined;
  const near = [...engine.store.all()].filter(
    (n) => n.id.length > 9 && wrongLetters(n.id, name) <= 4,
  );
  return near.length === 1 ? near[0]!.id : undefined;
}
function wrongLetters(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++)
      next.push(Math.min(next[j]! + 1, row[j + 1]! + 1, row[j]! + (a[i] === b[j] ? 0 : 1)));
    row = next;
  }
  return row.at(-1)!;
}

// the layer meant by an id, or by the name the agent gave it in an earlier batch
export const layerOf = (engine: Engine, name: string) =>
  engine.store.has(name) ? name : living(engine, name);

// models resend a batch that half worked, and go on using the names they gave. this remembers
// both, so a second try changes the layers it already made and puts the missing ones where they
// belonged, instead of drawing everything twice
export function secondTry(engine: Engine, pageId: string, ids: Record<string, string>) {
  const m = memory.get(engine) ?? { names: new Map(), failed: false, slots: new Map() };
  memory.set(engine, m);
  const made: Made[] = [];
  let failed = false;
  return {
    settle(raw: unknown): unknown {
      const op = raw as Op;
      const create = op.op === "create";
      const many = [op.with ?? [], op.ids ?? []].flat(2);
      for (const ref of [create ? null : op.id, op.parentId, op.to, ...many]) {
        if (typeof ref !== "string" || ids[ref] || engine.store.has(ref)) continue;
        const id = living(engine, ref);
        if (id) ids[ref] = id;
      }
      if (!create || typeof op.id !== "string") return op;
      const taken = [...Object.entries(ids), ...m.names].some(
        ([name, id]) => id === pageId && name !== op.id,
      );
      if (op.type === "page" && !taken && !engine.store.childIds(pageId).length) {
        // the first page of a new design is the empty one that is open
        ids[op.id] = pageId;
        const { x: _, y: __, ...props } = (op.props ?? {}) as Op;
        return { op: "update", id: pageId, props };
      }
      if (!m.failed) return op;
      const old = living(engine, op.id);
      if (old && !Object.values(ids).includes(old) && engine.store.get(old)?.type === op.type) {
        if (isTmpId(op.id)) ids[op.id] = old;
        const { color, ...props } = (op.props ?? {}) as Op;
        if (typeof color === "string" && color.startsWith("#")) props.color = color;
        if (typeof op.text === "string") props.text = op.text;
        return { op: "update", id: old, props };
      }
      const next = living(engine, m.slots.get(op.id) ?? "");
      return next && !op.at ? { ...op, at: { before: next } } : op;
    },
    note(raw: unknown, ok: boolean) {
      const { op, id, parentId } = raw as Op;
      failed ||= !ok;
      // set up by its own id, so the next page asked for is another one
      if (ok && op === "update" && id === pageId) m.names.set(pageId, pageId);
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
