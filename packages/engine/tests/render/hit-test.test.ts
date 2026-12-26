import { expect, test } from "vitest";
import { applyOps, Engine, hitTest } from "../../src";

test("a group is hit where it has a layer, not in the gaps between them", () => {
  const engine = new Engine();
  const page = engine.addPage(400, 400, "#ffffff");
  const rect = (id: string, parentId: string, x: number, y: number) =>
    ({ op: "create", id, type: "rect", parentId, props: { x, y, w: 80, h: 80 } }) as never;
  const all = { x: 0, y: 0, w: 400, h: 400 };
  const { ids } = applyOps(engine, {
    label: "draw",
    ops: [
      rect("tmp_under", page, 160, 160),
      { op: "create", id: "tmp_g", type: "group", parentId: page, props: all } as never,
      rect("tmp_a", "tmp_g", 0, 0),
      rect("tmp_b", "tmp_g", 320, 320),
    ],
  }) as { ids: Record<string, string> };
  expect(hitTest(engine.store, page, 40, 40)).toBe(ids.tmp_g);
  expect(hitTest(engine.store, page, 200, 200)).toBe(ids.tmp_under);
  expect(hitTest(engine.store, page, 280, 40)).toBeNull();
});
