import { expect, test } from "vitest";
import { applyOps, Engine, hugGroups } from "../src";

test("groups shrink to what is in them, inner ones first, and nothing moves", () => {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000, "#ffffff");
  const create = (id: string, type: string, parentId: string, props: object) =>
    ({ op: "create", id, type, parentId, props }) as never;
  const whole = { x: 0, y: 0, w: 1000, h: 1000 };
  const { ids } = applyOps(engine, {
    label: "draw",
    ops: [
      create("tmp_out", "group", page, whole),
      create("tmp_in", "group", "tmp_out", whole),
      create("tmp_a", "rect", "tmp_in", { x: 300, y: 400, w: 50, h: 60 }),
      create("tmp_b", "rect", "tmp_out", { x: 500, y: 600, w: 100, h: 100 }),
      create("tmp_turned", "group", page, { ...whole, rotation: 20 }),
      create("tmp_c", "rect", "tmp_turned", { x: 10, y: 10, w: 10, h: 10 }),
    ],
  }) as { ids: Record<string, string> };
  applyOps(engine, { label: "hug", ops: hugGroups(engine.store, page) });
  const at = (id: string) => engine.store.get(ids[id]!)!;
  expect(at("tmp_out")).toMatchObject({ x: 300, y: 400, w: 300, h: 300 });
  expect(at("tmp_in")).toMatchObject({ x: 0, y: 0, w: 50, h: 60 });
  expect(at("tmp_a")).toMatchObject({ x: 0, y: 0, w: 50, h: 60 });
  expect(at("tmp_b")).toMatchObject({ x: 200, y: 200 });
  expect(at("tmp_turned")).toMatchObject(whole);
  expect(hugGroups(engine.store, page)).toEqual([]);
});
