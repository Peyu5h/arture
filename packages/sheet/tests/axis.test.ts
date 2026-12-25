import { expect, it } from "vitest";
import { Axis, type AxisChange } from "../src";

const ids = (a: Axis, n = 8) => Array.from({ length: n }, (_, i) => a.id(i)).join(" ");

it("keeps names through adding, deleting and moving", () => {
  const log: AxisChange[] = [{ op: "add", id: "k", n: 2, at: "3" }];
  expect(ids(new Axis(100, log))).toBe("0 1 2 k.0 k.1 3 4 5");
  log.push({
    op: "del",
    runs: [
      ["", 1, 1],
      ["k", 0, 1],
    ],
  });
  const a = new Axis(100, log);
  expect(ids(a)).toBe("0 2 k.1 3 4 5 6 7");
  expect(a.count).toBe(100);
  expect(a.pos("1")).toEqual({ i: 1, dead: true });
  expect(a.pos("k.1")).toEqual({ i: 2, dead: false });
  log.push({ op: "move", runs: a.spans(1, 2), at: "5", after: true });
  const b = new Axis(100, log);
  expect(ids(b)).toBe("0 3 4 5 2 k.1 6 7");
  for (let i = 0; i < b.count; i++) expect(b.index(b.id(i))).toBe(i);
  expect(b.spans(3, 4)).toEqual([
    ["", 5, 1],
    ["", 2, 1],
    ["k", 1, 1],
    ["", 6, 1],
  ]);
});

it("two people adding rows apart from each other both keep theirs", () => {
  const one: AxisChange = { op: "add", id: "a", n: 1, at: "2" };
  const two: AxisChange = { op: "add", id: "b", n: 1, at: "2", after: true };
  expect(ids(new Axis(9, [one, two]))).toBe(ids(new Axis(9, [two, one])));
});

it("a move into itself or by a lost name changes nothing", () => {
  const a = new Axis(9, [
    { op: "move", runs: [["", 2, 3]], at: "3" },
    { op: "add", id: "x", n: 1, at: "nobody.4" },
  ]);
  expect(ids(a, 9)).toBe("0 1 2 3 4 5 6 7 8");
});
