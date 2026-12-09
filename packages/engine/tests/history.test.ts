import { describe, expect, it } from "vitest";
import { applyOps, Engine } from "../src";

describe("history", () => {
  it("undoes a whole ai run as one step and restores selection", () => {
    const engine = new Engine();
    const page = engine.addPage(1080, 1080);
    engine.history.manager.clear();
    engine.select([page]);
    engine.history.beginGroup();
    for (let i = 0; i < 5; i++) {
      applyOps(engine, {
        label: `step ${i}`,
        ops: [{ op: "create", id: "tmp_r", type: "rect", parentId: page }],
      });
    }
    engine.history.endGroup();
    expect(engine.store.childIds(page)).toHaveLength(5);
    engine.select([]);
    expect(engine.history.undo()).toBe(true);
    expect(engine.store.childIds(page)).toHaveLength(0);
    expect(engine.selected).toEqual([page]);
    expect(engine.history.canUndo).toBe(false);
    engine.history.redo();
    expect(engine.store.childIds(page)).toHaveLength(5);
  });

  it("keeps separate local transactions as separate steps", () => {
    const engine = new Engine();
    const page = engine.addPage(100, 100);
    engine.history.manager.clear();
    const { ids } = applyOps(
      engine,
      { label: "a", ops: [{ op: "create", id: "tmp_a", type: "rect", parentId: page }] },
      { origin: "local" },
    );
    applyOps(
      engine,
      { label: "b", ops: [{ op: "update", id: ids.tmp_a!, props: { x: 50 } }] },
      { origin: "local" },
    );
    engine.history.undo();
    expect(engine.store.get(ids.tmp_a!)?.x).toBe(0);
    engine.history.undo();
    expect(engine.store.has(ids.tmp_a!)).toBe(false);
  });

  it("does not record remote or migration writes", () => {
    const engine = new Engine();
    engine.addPage(100, 100);
    engine.history.manager.clear();
    engine.transact(() => engine.addPage(50, 50), "migration");
    expect(engine.history.canUndo).toBe(false);
  });
});
