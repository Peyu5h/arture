import { expect, it } from "vitest";
import { applyOps, Engine } from "../src";

const line = (id: string, y: number, size: number) => ({
  op: "create" as const,
  id,
  type: "text" as const,
  parentId: "",
  props: { text: id, x: 60, y, w: 400, h: size, size, spacing: -2, name: id },
});

function headline() {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const ops = [line("tmp_a", 100, 100), line("tmp_b", 200, 100), line("tmp_c", 300, 50)];
  const r = applyOps(engine, { label: "t", ops: ops.map((o) => ({ ...o, parentId: page })) });
  return { engine, page, ids: Object.values(r.ids) as [string, string, string] };
}

it("a stacked headline shrinks as one piece and keeps its left edge", () => {
  const { engine, ids } = headline();
  const [id, ...others] = ids;
  const r = applyOps(engine, { label: "s", ops: [{ op: "scale", id, with: others, by: 0.8 }] });
  expect(r.errors).toEqual([]);
  const [a, b, c] = ids.map((x) => engine.store.get(x)!);
  expect([a!.x, b!.x, c!.x]).toEqual([60, 60, 60]);
  // lines that met still meet
  expect(b!.y).toBeCloseTo(a!.y + a!.h);
  expect(c!.y).toBeCloseTo(b!.y + b!.h);
  expect(a).toMatchObject({ w: 320, h: 80, runs: [{ size: 80, spacing: -1.6 }] });
  engine.history.undo();
  expect(engine.store.get(id)).toMatchObject({ y: 100, h: 100 });
});

it("a frame takes its contents along, and layers of different parents are refused", () => {
  const { engine, page, ids } = headline();
  const made = applyOps(engine, {
    label: "f",
    ops: [
      { op: "create", id: "tmp_f", type: "frame", parentId: page, props: { w: 200, h: 100 } },
      {
        op: "create",
        id: "tmp_r",
        type: "rect",
        parentId: "tmp_f",
        props: { x: 10, w: 50, h: 50, radius: 8 },
      },
    ],
  }).ids;
  applyOps(engine, { label: "s", ops: [{ op: "scale", id: made.tmp_f!, by: 2 }] });
  expect(engine.store.get(made.tmp_f!)).toMatchObject({ w: 400, h: 200 });
  expect(engine.store.get(made.tmp_r!)).toMatchObject({ x: 20, w: 100, h: 100, radius: 16 });
  const bad = { op: "scale", id: ids[0], with: [made.tmp_r!], by: 2 };
  expect(applyOps(engine, { label: "s", ops: [bad] }).errors).toHaveLength(1);
});
