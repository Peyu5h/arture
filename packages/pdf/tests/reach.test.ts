import { expect, it } from "vitest";
import {
  between,
  corners,
  type Line,
  lineAt,
  linesOf,
  type Said,
  stops,
  textOf,
  wordAt,
} from "../src";

// letters ten wide, on lines twenty apart
let n = 0;
const said = (text: string, x: number, y: number, angle = 0): Said => ({
  n: n++,
  text,
  x,
  y,
  angle,
  w: text.length * 10,
  size: 16,
  ends: [...text].map((_, i) => (i + 1) * 10),
  stretch: 1,
  font: "f",
  color: "#000000",
  hidden: false,
  room: 0,
});
const page = linesOf([said("one", 0, 20), said("two", 35, 20), said("three four", 0, 40)]);

it("knows where the letters of a line stand, a space between two strings too", () => {
  expect(page.map((l) => l.text)).toEqual(["one two", "three four"]);
  expect(stops(page[0]!)).toEqual([0, 10, 20, 30, 35, 45, 55, 65]);
});

it("finds the line at a point", () => {
  expect(lineAt(page, { x: 5, y: 15 })?.text).toBe("one two");
  expect(lineAt(page, { x: 5, y: 200 })).toBeNull();
  expect(lineAt(page, { x: 5, y: 50 }, 10)?.text).toBe("three four");
});

it("reads from one point to another, either way", () => {
  const [a, b] = [
    { x: 36, y: 15 },
    { x: 52, y: 36 },
  ];
  expect(textOf(between(page, a, b))).toBe("two\nthree");
  expect(textOf(between(page, b, a))).toBe("two\nthree");
  expect(between(page, a, a)).toEqual([]);
  expect(between([], a, b)).toEqual([]);
});

it("takes the word at a point", () => {
  expect(textOf(wordAt(page, { x: 71, y: 36 }))).toBe("four");
  expect(textOf(wordAt(page, { x: 300, y: 300 }))).toBe("");
});

it("gives the corners of a part of a line that runs up the page", () => {
  const [line] = linesOf([said("up", 100, 100, -90)]) as [Line];
  const round = corners({ line, from: 0, to: 2 }, 1, 0).map((p) => [
    Math.round(p.x),
    Math.round(p.y),
  ]);
  expect(round).toEqual([
    [84, 100],
    [84, 80],
    [100, 80],
    [100, 100],
  ]);
});
