import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { applyOps, Engine, REMOTE } from "../src";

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

  it("spike 4: 40 streamed ops with a remote edit mid-run undo in one step", async () => {
    const engine = new Engine();
    const page = engine.addPage(1080, 1080);
    const other = engine.addPage(500, 500);
    engine.history.manager.clear();
    engine.select([page]);
    engine.history.beginGroup();
    for (let i = 0; i < 40; i++) {
      applyOps(engine, {
        label: `op ${i}`,
        ops: [{ op: "create", id: "tmp_r", type: "rect", parentId: page, props: { x: i } }],
      });
      if (i === 20) {
        const peer = new Engine(new Y.Doc());
        Y.applyUpdate(peer.ydoc, Y.encodeStateAsUpdate(engine.ydoc));
        const before = Y.encodeStateVector(peer.ydoc);
        applyOps(peer, { label: "peer", ops: [{ op: "update", id: other, props: { x: 7 } }] });
        Y.applyUpdate(engine.ydoc, Y.encodeStateAsUpdate(peer.ydoc, before), REMOTE);
      }
      await new Promise((r) => setTimeout(r, 1));
    }
    engine.history.endGroup();
    engine.select([]);
    expect(engine.store.childIds(page)).toHaveLength(40);
    expect(engine.history.undo()).toBe(true);
    expect(engine.store.childIds(page)).toHaveLength(0);
    expect(engine.store.get(other)?.x).toBe(7);
    expect(engine.selected).toEqual([page]);
    expect(engine.history.canUndo).toBe(false);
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
