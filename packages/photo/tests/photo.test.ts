import { expect, it } from "vitest";
import * as Y from "yjs";
import {
  add,
  apply,
  change,
  crop,
  develop,
  duplicate,
  type Layer,
  matrixOf,
  merge,
  mirror,
  Photo,
  paint,
  remove,
  reorder,
  resize,
  setMask,
  turn,
} from "../src";

function made(w = 400, h = 200) {
  const photo = new Photo(new Y.Doc());
  photo.edit(() => {
    photo.size = { w, h };
  });
  const base = add(photo, {
    type: "picture",
    name: "Hills",
    asset: "a1",
    x: 0,
    y: 0,
    w,
    h,
    size: [w * 2, h * 2],
  });
  photo.history.clear();
  return { photo, base };
}
const names = (p: Photo) => p.layers.map((l) => l.name);
const spot = (l: Layer, x: number, y: number) => {
  const at = apply(matrixOf(l, l.size), { x, y });
  return [Math.round(at.x * 100) / 100, Math.round(at.y * 100) / 100];
};

it("adds, orders, copies and removes layers, one step back each", () => {
  const { photo, base } = made();
  const top = add(photo, { type: "paint", name: "Paint" });
  const mid = add(photo, { type: "adjust", name: "Light" }, base);
  expect(names(photo)).toEqual(["Hills", "Light", "Paint"]);
  reorder(photo, top, 0);
  expect(names(photo)).toEqual(["Paint", "Hills", "Light"]);
  duplicate(photo, base);
  expect(names(photo)).toEqual(["Paint", "Hills", "Hills copy", "Light"]);
  remove(photo, mid);
  for (let i = 0; i < 5; i++) photo.history.undo();
  expect(names(photo)).toEqual(["Hills"]);
});

it("a slider that moves is one step, and settings back at zero are gone", () => {
  const { photo, base } = made();
  for (const exposure of [5, 10, 20]) develop(photo, base, { exposure }, "exposure");
  photo.part();
  develop(photo, base, { exposure: 30 }, "exposure");
  expect(photo.history.undoStack).toHaveLength(2);
  develop(photo, base, {
    exposure: 0,
    curves: {
      rgb: [
        [0, 0],
        [1, 1],
      ],
    },
  });
  expect(photo.layer(base)?.develop).toBeUndefined();
});

it("painted pieces and masks come and go with their layer", () => {
  const { photo, base } = made();
  paint(
    photo,
    base,
    "pixels",
    new Map([
      ["0,0", "p1"],
      ["1,0", "p2"],
    ]),
  );
  paint(photo, base, "pixels", new Map([["1,0", null]]));
  setMask(photo, base, { base: 0, pieces: new Map([["0,0", "m1"]]) });
  expect([...photo.pixels(base)]).toEqual([["0,0", "p1"]]);
  const copy = duplicate(photo, base)!;
  expect(photo.mask(copy)).toEqual({ base: 0, pieces: new Map([["0,0", "m1"]]) });
  setMask(photo, base, null);
  expect([...photo.used()].sort()).toEqual(["m1", "p1"]);
  photo.history.undo();
  expect(photo.mask(base)?.base).toBe(0);
});

it("a point of a layer stays on its spot when the picture is cut, turned and mirrored", () => {
  const { photo, base } = made();
  expect(spot(photo.layer(base)!, 200, 100)).toEqual([100, 50]);
  crop(photo, { x: 50, y: 20, w: 300, h: 100 });
  expect(photo.size).toEqual({ w: 300, h: 100 });
  expect(spot(photo.layer(base)!, 200, 100)).toEqual([50, 30]);
  turn(photo, 1);
  expect(photo.size).toEqual({ w: 100, h: 300 });
  expect(spot(photo.layer(base)!, 200, 100)).toEqual([70, 50]);
  mirror(photo, "x");
  expect(spot(photo.layer(base)!, 200, 100)).toEqual([30, 50]);
  resize(photo, 200, 900);
  expect(spot(photo.layer(base)!, 200, 100)).toEqual([60, 150]);
  for (let i = 0; i < 4; i++) photo.history.undo();
  expect(spot(photo.layer(base)!, 200, 100)).toEqual([100, 50]);
});

it("layers become one where they stood", () => {
  const { photo, base } = made();
  const a = add(photo, { type: "paint", name: "A" });
  add(photo, { type: "paint", name: "B" });
  merge(photo, [base, a], { type: "paint", name: "Both" }, new Map([["0,0", "x"]]));
  expect(names(photo)).toEqual(["Both", "B"]);
  photo.history.undo();
  expect(names(photo)).toEqual(["Hills", "A", "B"]);
});

it("passes over a layer it cannot read and keeps it", () => {
  const { photo, base } = made();
  photo.edit(() => photo.stored.set("later", new Y.Map([["type", "hologram"]])));
  change(photo, base, { opacity: 0.5 });
  expect(names(photo)).toEqual(["Hills"]);
  expect(photo.stored.has("later")).toBe(true);
});

it("keeps the order of layers added in one edit", () => {
  const { photo } = made();
  photo.edit(() => {
    for (const name of ["a", "b", "c", "d"]) add(photo, { type: "paint", name });
  });
  expect(names(photo)).toEqual(["Hills", "a", "b", "c", "d"]);
  photo.history.undo();
  expect(names(photo)).toEqual(["Hills"]);
});
