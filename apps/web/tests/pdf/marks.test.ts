import { expect, it } from "vitest";
import * as Y from "yjs";
import { marksOf } from "../../src/pdf/every/marks";
import { BEGIN, type Every, readEvery } from "../../src/pdf/every/settings";

const page = (n: number) => ({ w: 600, h: 800, n, count: 12 });
const said = (every: Every, n: number) =>
  marksOf(every, page(n)).map((m) => m.runs.map((r) => r.text).join(""));

it("numbers pages from the one it is told to, with the number it is told", () => {
  const numbers = { ...BEGIN.numbers, look: "Page 1 of 9", from: 3, first: 1 } as const;
  expect(said({ numbers }, 2)).toEqual([]);
  expect(said({ numbers }, 3)).toEqual(["Page 1 of 10"]);
  expect(said({ numbers }, 12)).toEqual(["Page 10 of 10"]);
  expect(said({ numbers: { ...BEGIN.numbers, look: "1", first: 19 } }, 1)).toEqual(["19"]);
});

it("stacks two lines that want the same place", () => {
  const numbers = { ...BEGIN.numbers, side: "left" } as const;
  const footer = { text: "Lease", side: "left" } as const;
  const [a, b] = marksOf({ numbers, footer }, page(1));
  expect(a!.y - b!.y).toBeCloseTo(a!.h);
  expect(a!.y + a!.h).toBeLessThan(800);
});

it("leaves out what is empty, and what it does not understand", () => {
  expect(said({ header: { text: "  ", side: "left" } }, 1)).toEqual([]);
  const map = new Y.Doc().getMap<unknown>("every");
  map.set("header", { text: "Lease", side: "up" });
  map.set("footer", { text: "Lease", side: "left" });
  map.set("hologram", {});
  expect(readEvery(map)).toEqual({ footer: { text: "Lease", side: "left" } });
});
