import { describe, expect, it } from "vitest";
import {
  alike,
  blank,
  combine,
  extent,
  feathered,
  grown,
  inverted,
  lineThrough,
  lookup,
  refined,
  settled,
  tidy,
} from "../src";

const from = (rows: string[]) => ({
  ...{ w: rows[0]!.length, h: rows.length },
  data: Uint8Array.from(rows.join(""), (c) => (c === "#" ? 255 : 0)),
});
const show = ({ w, data }: { w: number; data: Uint8Array }) =>
  Array.from({ length: data.length / w }, (_, y) =>
    Array.from(data.subarray(y * w, y * w + w), (v) => (v > 127 ? "#" : ".")).join(""),
  );
const square = from([".......", ".......", "..###..", "..###..", "..###..", ".......", "......."]);

it("adds, takes away and keeps what is in both", () => {
  const [a, b] = [from(["##."]), from([".##"])];
  expect(show(combine(a, b, "add"))).toEqual(["###"]);
  expect(show(combine(a, b, "subtract"))).toEqual(["#.."]);
  expect(show(combine(a, b, "intersect"))).toEqual([".#."]);
  expect(show(combine(null, b, "add"))).toEqual([".##"]);
  expect(show(inverted(a))).toEqual(["..#"]);
});

it("grows round and shrinks back", () => {
  expect(show(grown(square, 2))).toEqual([
    ".#####.",
    "#######",
    "#######",
    "#######",
    "#######",
    "#######",
    ".#####.",
  ]);
  expect(show(grown(square, -1))[3]).toBe("...#...");
  expect(extent(square)).toEqual({ x: 2, y: 2, w: 3, h: 3 });
  expect(extent(blank(3, 3))).toBeNull();
});

it("a soft edge falls off evenly on both sides", () => {
  const wide = blank(200, 1);
  wide.data.fill(255, 100);
  const { data } = feathered(wide, 8);
  expect(data[100]! + data[99]!).toBeGreaterThan(245);
  expect(data[100]! + data[99]!).toBeLessThan(265);
  expect(data[60]).toBe(0);
  expect(data[140]).toBe(255);
});

it("the wand stops where the colour does, or finds it everywhere", () => {
  const rows = ["##..#", "##..#", "...##"];
  const { w, h, data } = from(rows);
  const pic = { w, h, data: Uint8Array.from([...data].flatMap((v) => [v, v, v, 255])) };
  expect(show(alike(pic, 0, 0, 10))).toEqual(["##...", "##...", "....."]);
  expect(show(alike(pic, 0, 0, 10, false))).toEqual(rows);
  expect(show(alike(pic, 2, 2, 10))).toEqual(["..##.", "..##.", "###.."]);
});

it("curves pass their points without swinging past them", () => {
  const f = lineThrough([
    [0, 0],
    [0.25, 0.5],
    [0.5, 0.5],
    [1, 1],
  ]);
  expect(f(0.25)).toBeCloseTo(0.5);
  for (let x = 0.25; x <= 0.5; x += 0.02) expect(f(x)).toBeCloseTo(0.5);
  const table = lookup({ levels: { black: 0.2, mid: 1, white: 0.8, from: 0, to: 1 } });
  expect(table[51 * 4]).toBeCloseTo(0, 2);
  expect(table[204 * 4]).toBeCloseTo(1, 2);
});

it("a look is laid under the settings of the layer", () => {
  const half = settled({ look: { id: "noir", amount: 50 }, contrast: 10 });
  expect(half.contrast).toBe(31);
  expect(half.grey).toBe(0.5);
  expect(tidy({ look: { id: "noir", amount: 0 }, hue: 0 })).toBeUndefined();
});

describe("refined", () => {
  it("is the same as doing it to all of the picture", () => {
    const a = blank(90, 70);
    for (let y = 25; y < 45; y++) for (let x = 30; x < 60; x++) a.data[y * 90 + x] = 255;
    const all = feathered(grown(a, 4), 3);
    const some = refined(a, 4, 3);
    const far = all.data.reduce((m, v, i) => Math.max(m, Math.abs(v - some.data[i]!)), 0);
    expect(far).toBeLessThanOrEqual(1);
    expect(refined(a, 0, 0)).toBe(a);
  });
});
