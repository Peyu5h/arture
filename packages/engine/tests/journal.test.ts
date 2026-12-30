import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { applyOps, Engine, Journal, type Step } from "../src";

const run = (engine: Engine, ...ops: object[]) => {
  const r = applyOps(engine, { label: "x", ops });
  expect(r.errors).toEqual([]);
  return r.ids;
};
const rect = (id: string, parentId: string, x = 0) => ({
  op: "create",
  id,
  type: "rect",
  parentId,
  props: { x, y: 0, w: 10, h: 10 },
});
const tree = (engine: Engine) =>
  Object.fromEntries([...engine.store.all()].map((n) => [n.id, n]).sort());

function design() {
  const engine = new Engine();
  const page = engine.addPage(100, 100);
  const ids = run(
    engine,
    rect("tmp_a", page, 1),
    rect("tmp_b", page, 2),
    { op: "create", id: "tmp_f", type: "frame", parentId: page, props: { w: 50, h: 50 } },
    rect("tmp_c", "tmp_f", 3),
    { op: "create", id: "tmp_t", type: "text", parentId: page, text: "Hello there" },
  );
  const { tmp_a, tmp_b, tmp_c, tmp_f, tmp_t } = ids as Record<string, string>;
  return { engine, page, a: tmp_a!, b: tmp_b!, c: tmp_c!, f: tmp_f!, t: tmp_t! };
}

// the same document in a new tab, with only what was kept
function reload(engine: Engine, kept: Step[]) {
  const ydoc = new Y.Doc();
  Y.applyUpdate(ydoc, Y.encodeStateAsUpdate(engine.ydoc));
  const next = new Engine(ydoc);
  const journal = new Journal(next);
  journal.load(structuredClone(kept));
  return { engine: next, journal };
}

function asked(engine: Engine, journal: Journal, id: string, ...ops: object[]) {
  journal.begin();
  journal.name(id);
  return ops.length ? run(engine, ...ops) : {};
}

describe("taking a request back after a reload", () => {
  const cases: [string, (d: ReturnType<typeof design>) => object[]][] = [
    ["create", (d) => [rect("tmp_n", d.f)]],
    ["change", (d) => [{ op: "update", id: d.a, props: { x: 40, opacity: 0.5, name: "Box" } }]],
    ["delete with its children", (d) => [{ op: "delete", id: d.f }]],
    [
      "move and order",
      (d) => [
        { op: "move", id: d.a, parentId: d.f },
        { op: "reorder", id: d.b, to: "front" },
      ],
    ],
    ["text runs", (d) => [{ op: "text", id: d.t, text: "Other words", color: "#ff0000" }]],
    [
      "a page added",
      (d) => [
        { op: "create", id: "tmp_p", type: "page", props: {} },
        rect("tmp_n", "tmp_p"),
        { op: "move", id: d.a, parentId: "tmp_p" },
      ],
    ],
  ];
  it.each(cases)("%s", (_, ops) => {
    const d = design();
    const before = tree(d.engine);
    const journal = new Journal(d.engine);
    asked(d.engine, journal, "m1", ...ops(d));
    const after = tree(d.engine);
    const r = reload(d.engine, journal.steps);
    expect(tree(r.engine)).toEqual(after);
    expect(r.journal.canRestore("m1")).toBe(true);
    r.journal.restore("m1");
    expect(tree(r.engine)).toEqual(before);
    expect(r.journal.canRestore("m1")).toBe(false);
    r.engine.history.undo();
    expect(tree(r.engine)).toEqual(after);
    expect(r.engine.history.canUndo).toBe(false);
  });

  it("takes later requests and edits by hand along", () => {
    const d = design();
    const journal = new Journal(d.engine);
    const first = tree(d.engine);
    const { tmp_n } = asked(d.engine, journal, "m1", rect("tmp_n", d.page));
    const second = tree(d.engine);
    asked(d.engine, journal, "m2", { op: "update", id: tmp_n, props: { x: 9 } });
    const r = reload(d.engine, journal.steps);
    r.engine.transact(() => r.engine.patchNode(d.b, { x: 77 }));
    const again = reload(r.engine, r.journal.steps);
    again.journal.restore("m2");
    expect(tree(again.engine)).toEqual(second);
    again.journal.restore("m1");
    expect(tree(again.engine)).toEqual(first);
  });

  it("leaves a layer alone when its place is gone, and what others put in", () => {
    const d = design();
    const journal = new Journal(d.engine);
    const { tmp_g } = asked(
      d.engine,
      journal,
      "m1",
      { op: "update", id: d.a, props: { x: 40 } },
      { op: "move", id: d.c, parentId: d.page },
      { op: "create", id: "tmp_g", type: "frame", parentId: d.page, props: { w: 9, h: 9 } },
    );
    const r = reload(d.engine, journal.steps);
    // somebody else, whose edits are not ours to take back
    r.engine.transact(() => {
      r.engine.removeNode(d.f);
      r.engine.patchNode(d.b, { parentId: tmp_g });
    }, "migration");
    r.journal.restore("m1");
    expect(r.engine.store.get(d.a)?.x).toBe(1);
    expect(r.engine.store.get(d.c)?.parentId).toBe(d.page);
    expect(r.engine.store.get(d.b)?.parentId).toBe(tmp_g);
    expect(r.engine.store.has(tmp_g!)).toBe(true);
  });

  it("offers nothing for a request that drew nothing or was already undone", () => {
    const d = design();
    const journal = new Journal(d.engine);
    asked(d.engine, journal, "m1");
    expect(journal.canRestore("m1")).toBe(false);
    const mark = d.engine.history.mark();
    asked(d.engine, journal, "m2", { op: "delete", id: d.a });
    d.engine.history.restore(mark);
    journal.settle();
    expect(journal.steps.some((s) => s.id === "m2")).toBe(false);
    expect(journal.canRestore("m2")).toBe(false);
  });

  it("keeps the last 20 requests", () => {
    const d = design();
    const journal = new Journal(d.engine);
    for (let i = 0; i < 25; i++)
      asked(d.engine, journal, `m${i}`, { op: "update", id: d.a, props: { x: 100 + i } });
    expect(journal.steps).toHaveLength(20);
    expect(journal.canRestore("m4")).toBe(false);
    journal.restore("m5");
    expect(d.engine.store.get(d.a)?.x).toBe(104);
  });
});
