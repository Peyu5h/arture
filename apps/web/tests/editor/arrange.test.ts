import { applyOps, Engine, LOCAL } from "@arture/engine";
import { expect, test } from "vitest";
import { align, distribute, group, ungroup } from "@/editor/arrange";
import { copy, paste } from "@/editor/clipboard";
import { matches } from "@/editor/commands";
import type { Viewport } from "@/editor/viewport";

function setup(boxes: [number, number, number, number][]) {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const vp = {
    apply: (label: string, ops: unknown[]) => applyOps(engine, { label, ops }, { origin: LOCAL }),
    toWorld: () => ({ x: 500, y: 500, sx: 0, sy: 0 }),
  } as unknown as Viewport;
  const r = vp.apply(
    "setup",
    boxes.map(([x, y, w, h], i) => ({
      op: "create",
      id: `tmp_${i}`,
      type: "rect",
      parentId: page,
      props: { x, y, w, h },
    })),
  );
  const ids = boxes.map((_, i) => r.ids[`tmp_${i}`]!);
  return { engine, page, vp, ids, at: (id: string) => engine.store.get(id)! };
}

test("one layer aligns to the page, several to their bounds", () => {
  const { engine, page, vp, ids, at } = setup([
    [10, 10, 100, 50],
    [300, 200, 50, 50],
  ]);
  engine.select([ids[0]!]);
  align(vp, engine, page, "center");
  expect(at(ids[0]!).x).toBe(450);
  engine.select(ids);
  align(vp, engine, page, "bottom");
  expect([at(ids[0]!).y, at(ids[1]!).y]).toEqual([200, 200]);
});

test("distribute leaves equal gaps and keeps the ends", () => {
  const { engine, vp, ids, at } = setup([
    [0, 0, 100, 10],
    [120, 0, 100, 10],
    [500, 0, 100, 10],
  ]);
  engine.select(ids);
  distribute(vp, engine, "x");
  expect(ids.map((id) => at(id).x)).toEqual([0, 250, 500]);
});

test("group keeps positions and order, ungroup restores them", () => {
  const { engine, page, vp, ids, at } = setup([
    [100, 100, 50, 50],
    [200, 150, 50, 50],
  ]);
  engine.select(ids);
  group(vp, engine);
  const g = engine.selected[0]!;
  expect(at(g)).toMatchObject({ type: "group", x: 100, y: 100, w: 150, h: 100 });
  expect(engine.store.childIds(g)).toEqual(ids);
  expect(engine.store.absolute(ids[1]!)).toMatchObject({ x: 200, y: 150 });
  ungroup(vp, engine);
  expect(engine.store.childIds(page)).toEqual(ids);
  expect([at(ids[1]!).x, at(ids[1]!).y]).toEqual([200, 150]);
  expect(engine.store.has(g)).toBe(false);
});

test("paste lands a copy offset on the same page and in place on another", () => {
  const { engine, page, vp, ids, at } = setup([[100, 100, 50, 50]]);
  engine.select(ids);
  copy(engine, page);
  paste(vp, engine, page);
  expect(at(engine.selected[0]!).x).toBe(124);
  const other = engine.addPage(1000, 1000);
  paste(vp, engine, other);
  expect(at(engine.selected[0]!)).toMatchObject({ x: 100, parentId: other });
});

test("shortcuts match physical keys and exact modifiers", () => {
  const key = (code: string, mods: Partial<KeyboardEvent> = {}) =>
    ({
      code,
      key: "",
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      ...mods,
    }) as KeyboardEvent;
  expect(matches(key("KeyG", { ctrlKey: true }), "Mod G")).toBe(true);
  expect(matches(key("KeyG", { ctrlKey: true, shiftKey: true }), "Mod G")).toBe(false);
  expect(matches(key("KeyA", { altKey: true }), "Alt A")).toBe(true);
  expect(matches(key("BracketRight", { metaKey: true, shiftKey: true }), "Mod Shift ]")).toBe(true);
});
