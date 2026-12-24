import { expect, test } from "vitest";
import { applyOps, Engine } from "../src";
import { trimPath } from "../src/path-box";

test("a drawing is moved to its own corner and measured", () => {
  expect(trimPath("M540 600 L640 600 l0 50 H540 Z")).toEqual({
    d: "M0 0L100 0l0 50H0Z",
    x: 540,
    y: 600,
    w: 100,
    h: 50,
  });
});

test("a circle made of two arcs has its full height", () => {
  expect(trimPath("m10 60a50 50 0 1 0 100 0a50 50 0 1 0 -100 0z")).toMatchObject({
    x: 10,
    y: 10,
    w: 100,
    h: 100,
  });
});

test("a drawing of several closed pieces keeps every piece", () => {
  expect(trimPath("M10 10H20V20ZM30 30h5v5z")).toMatchObject({
    d: "M0 0H10V10ZM20 20h5v5z",
    w: 25,
  });
});

test("a half circle and a curve are only as big as they look", () => {
  const half = trimPath("M0 400 A400 400 0 0 1 800 400 Z")!;
  expect([half.x, half.y, half.w, half.h].map(Math.round)).toEqual([0, 0, 800, 400]);
  // the control points sit at 100, the curve itself only reaches 75
  expect(trimPath("M0 0C0 100 100 100 100 0")).toMatchObject({ w: 100, h: 75 });
  expect(trimPath("M0 0Q50 100 100 0T200 0")).toMatchObject({ y: -50, w: 200, h: 100 });
});

test("extra pairs after a move are lines, and nonsense is left alone", () => {
  expect(trimPath("M10 10 20 10 20 30")).toMatchObject({ d: "M0 0L10 0L10 20", w: 10, h: 20 });
  expect(trimPath("not a path")).toBeNull();
});

test("a path made without a view box gets the box of its drawing", () => {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const make = (props: object) => {
    const op = { op: "create", id: "tmp_p", type: "path", parentId: page, props };
    const r = applyOps(engine, { label: "p", ops: [op] });
    expect(r.errors).toEqual([]);
    return engine.store.get(r.ids.tmp_p!)!;
  };
  const d = "M100 50 L300 50 L300 350 Z";
  expect(make({ x: 10, y: 10, d })).toMatchObject({ x: 110, y: 60, w: 200, h: 300 });
  // a view box means the drawing is scaled into the size asked for
  expect(make({ w: 80, h: 80, d, viewBox: [400, 400] })).toMatchObject({ x: 0, w: 80, h: 80, d });
});
