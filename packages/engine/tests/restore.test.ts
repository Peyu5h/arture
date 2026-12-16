import { describe, expect, it } from "vitest";
import { applyOps, Engine } from "../src";

const add = (engine: Engine, page: string, x: number) =>
  applyOps(engine, {
    label: "add",
    ops: [
      { op: "create", id: "tmp_r", type: "rect", parentId: page, props: { x, y: 0, w: 10, h: 10 } },
    ],
  });

describe("restore to before a message", () => {
  it("undoes every step after the mark, and redo brings them back", () => {
    const engine = new Engine();
    const page = engine.addPage(100, 100);
    add(engine, page, 1);
    const mark = engine.history.mark();
    add(engine, page, 2);
    add(engine, page, 3);
    expect(engine.store.childIds(page)).toHaveLength(3);
    expect(engine.history.canRestore(mark)).toBe(true);
    expect(engine.history.restore(mark)).toBe(true);
    expect(engine.store.childIds(page)).toHaveLength(1);
    expect(engine.history.canRestore(mark)).toBe(false);
    engine.history.redo();
    engine.history.redo();
    expect(engine.store.childIds(page)).toHaveLength(3);
  });

  it("refuses once the mark itself was undone", () => {
    const engine = new Engine();
    const page = engine.addPage(100, 100);
    add(engine, page, 1);
    const mark = engine.history.mark();
    engine.history.undo();
    add(engine, page, 2);
    expect(engine.history.restore(mark)).toBe(false);
  });

  it("a mark taken on an empty history restores to the start", () => {
    const engine = new Engine();
    const page = engine.addPage(100, 100);
    const mark = engine.history.mark();
    add(engine, page, 1);
    expect(engine.history.restore(mark)).toBe(true);
    expect(engine.store.childIds(page)).toHaveLength(0);
  });
});
