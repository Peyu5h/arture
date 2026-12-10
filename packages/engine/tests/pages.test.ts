import { expect, it } from "vitest";
import { applyOps, Engine } from "../src";

function setup() {
  const engine = new Engine();
  const page = engine.addPage(1080, 1080);
  applyOps(engine, {
    label: "card",
    ops: [
      { op: "create", id: "tmp_f", type: "frame", parentId: page, props: { w: 400, h: 300 } },
      { op: "create", id: "tmp_r", type: "rect", parentId: "tmp_f", props: { w: 40, h: 40 } },
    ],
  });
  return { engine, page };
}

it("duplicates a page and its tree right after it", () => {
  const { engine, page } = setup();
  const last = engine.addPage(500, 500);
  const copy = engine.duplicatePage(page)!;
  expect(engine.store.pages().map((p) => p.id)).toEqual([page, copy, last]);
  const [frame] = engine.store.childIds(copy);
  expect(frame).not.toBe(engine.store.childIds(page)[0]);
  expect(engine.store.childIds(frame!)).toHaveLength(1);
  expect(engine.store.descendants(page)).toHaveLength(2);
});

it("removes a page but never the last one, and undo brings it back", () => {
  const { engine, page } = setup();
  expect(engine.removePage(page)).toBe(false);
  const second = engine.addPage(500, 500, "#ffffff", page);
  engine.history.manager.stopCapturing();
  expect(engine.removePage(page)).toBe(true);
  expect(engine.store.pages().map((p) => p.id)).toEqual([second]);
  engine.history.undo();
  expect(engine.store.pages().map((p) => p.id)).toEqual([page, second]);
  expect(engine.store.descendants(page)).toHaveLength(2);
});
