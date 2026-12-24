import type { Node } from "@arture/schema";
import { expect, it } from "vitest";
import { applyOps, Engine } from "../src";

// every letter is half its size wide, plus its spacing, and capitals are 0.7 of it tall
const measure = {
  font: "",
  letterSpacing: "0px",
  measureText(s: string) {
    const size = Number.parseFloat(/([\d.]+)px/.exec(measure.font)![1]!);
    const wide = size * 0.5 + Number.parseFloat(measure.letterSpacing);
    return {
      width: s.length * wide,
      fontBoundingBoxAscent: size * 0.8,
      fontBoundingBoxDescent: size * 0.2,
      actualBoundingBoxAscent: size * 0.7,
    };
  },
} as unknown as CanvasRenderingContext2D & { font: string; letterSpacing: string };

function draw(layers: [string, Record<string, unknown>, string?][]) {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const ids = applyOps(engine, {
    label: "t",
    ops: layers.map(([type, props, parent], i) => ({
      op: "create",
      id: `tmp_${i}`,
      type,
      parentId: parent ?? page,
      props,
    })),
  }).ids;
  const at = (i: number) => engine.store.get(ids[`tmp_${i}`]!)! as Node & { align?: string };
  const id = (i: number) => ids[`tmp_${i}`]!;
  const run = (op: Record<string, unknown>, ctx?: typeof measure) =>
    applyOps(engine, { label: "a", ops: [op] }, { measure: ctx });
  return { engine, page, at, id, run };
}
const rect = (x: number, y: number, w: number, h: number) => ["rect", { x, y, w, h }] as const;
const line = { lineHeight: 1, size: 40 };

it("one layer goes to the page and several to each other", () => {
  const d = draw([[...rect(10, 10, 100, 50)], [...rect(300, 200, 50, 50)]]);
  d.run({ op: "align", ids: [d.id(0)], x: "right", y: "bottom", margin: 40 });
  expect(d.at(0)).toMatchObject({ x: 860, y: 910 });
  d.run({ op: "align", ids: [d.id(0), d.id(1)], y: "top" });
  expect([d.at(0).y, d.at(1).y]).toEqual([200, 200]);
  d.engine.history.undo();
  expect(d.at(0)).toMatchObject({ x: 860, y: 910 });
});

it("children of frames and turned groups line up on the page, not in their parent", () => {
  const d = draw([
    ["frame", { x: 200, y: 100, w: 400, h: 400 }],
    ["rect", { x: 30, y: 30, w: 50, h: 50 }, "tmp_0"],
    ["group", { x: 500, y: 500, w: 200, h: 100, rotation: 90 }],
    ["rect", { x: 0, y: 0, w: 20, h: 20 }, "tmp_2"],
    [...rect(900, 0, 100, 100)],
  ]);
  d.run({ op: "align", ids: [d.id(1)], to: "page", x: "left", margin: 60 });
  expect(d.at(1)).toMatchObject({ x: -140, y: 30 });
  d.run({ op: "align", ids: [d.id(1)], to: d.id(0), x: "center", y: "middle" });
  expect(d.at(1)).toMatchObject({ x: 175, y: 175 });
  // the group's corner at 0,0 is drawn at its top right, 650, 450; down the page is along its x
  d.run({ op: "align", ids: [d.id(3)], to: d.id(4), y: "bottom" });
  expect(d.at(3)).toMatchObject({ x: -370, y: 0 });
});

it("a turned layer is placed by the box it covers", () => {
  const d = draw([["rect", { x: 400, y: 400, w: 200, h: 100, rotation: 90 }]]);
  d.run({ op: "align", ids: [d.id(0)], x: "left", y: "top" });
  expect(d.at(0)).toMatchObject({ x: -50, y: 50 });
});

it("text goes by its letters: a wide box sets the paragraph to that side", () => {
  const words = { ...line, text: "HELLO", x: 100, y: 300, w: 600, h: 80 };
  const d = draw([["text", words]]);
  d.run({ op: "align", ids: [d.id(0)], x: "right", y: "top", margin: 60 }, measure);
  // the box ends at the margin with the words against that end; 100 of letters in a box of 600
  expect(d.at(0)).toMatchObject({ align: "right", x: 340 });
  // the top of the capitals is at 60: 32 down to the baseline, 28 of it letter
  expect(d.at(0).y).toBe(56);
  // without a canvas there is only the box
  const e = draw([["text", words]]);
  e.run({ op: "align", ids: [e.id(0)], x: "left", margin: 60 });
  expect(e.at(0)).toMatchObject({ align: "left", x: 60 });
});

it("lines that wrap or stack keep their paragraph when centred", () => {
  const d = draw([
    // 20 a letter: two words a line, widest 220 of 260
    ["text", { ...line, text: "HELLO WORLD HELLO WORLD", x: 0, w: 260, h: 80 }],
    ["text", { ...line, text: "ONE\nTHREE", x: 0, y: 200, w: 600, h: 80 }],
  ]);
  d.run({ op: "align", ids: [d.id(0)], x: "center" }, measure);
  expect(d.at(0)).toMatchObject({ align: "left", x: 390 });
  d.run({ op: "align", ids: [d.id(1)], x: "center" }, measure);
  expect(d.at(1)).toMatchObject({ align: "left", x: 450 });
});

it("the space after the last spaced letter does not count", () => {
  const d = draw([["text", { ...line, text: "AB", spacing: 10, w: 60, h: 40, autoSize: "width" }]]);
  d.run({ op: "align", ids: [d.id(0)], x: "right" }, measure);
  expect(d.at(0).x).toBe(950);
});

it("a stack goes to the middle of the page as one block", () => {
  const d = draw([[...rect(0, 0, 400, 100)], [...rect(50, 120, 200, 40)]]);
  const ids = [d.id(0), d.id(1)];
  d.run({ op: "align", ids, to: "page", x: "center", y: "middle" });
  expect(d.at(0)).toMatchObject({ x: 300, y: 420 });
  expect(d.at(1)).toMatchObject({ x: 400, y: 540 });
});

it("distribute shares the space out or sets the gap", () => {
  const d = draw([
    [...rect(0, 0, 100, 10)],
    [...rect(500, 0, 100, 10)],
    [...rect(120, 0, 100, 10)],
  ]);
  const ids = [0, 1, 2].map(d.id);
  d.run({ op: "distribute", ids, axis: "x" });
  expect([0, 2, 1].map((i) => d.at(i).x)).toEqual([0, 250, 500]);
  d.run({ op: "distribute", ids, axis: "x", gap: 24 });
  expect([0, 2, 1].map((i) => d.at(i).x)).toEqual([0, 124, 248]);
});

it("says what is wrong, and takes the words a small model uses", () => {
  const d = draw([[...rect(0, 0, 100, 100)], [...rect(200, 0, 100, 100)]]);
  const why = (op: Record<string, unknown>) => d.run(op).errors[0]?.message;
  expect(why({ op: "align", ids: ["nope"], x: "left" })).toBe("node nope does not exist");
  expect(why({ op: "align", ids: [d.id(0)] })).toContain("x, y or both");
  expect(why({ op: "align", ids: [d.page], x: "left" })).toContain("not the page");
  expect(why({ op: "align", ids: [d.id(0)], to: "nope", x: "left" })).toContain("nope");
  expect(why({ op: "distribute", ids: [d.id(0), d.id(1)], axis: "x" })).toContain("three layers");
  expect(why({ op: "align", id: d.id(0), x: "middle", y: "centre" })).toBeUndefined();
  expect(d.at(0)).toMatchObject({ x: 450, y: 450 });
  expect(
    why({ op: "distribute", ids: [d.id(0), d.id(1)], axis: "vertical", gap: 0 }),
  ).toBeUndefined();
  expect(d.at(0).y).toBe(100);
  d.run({ op: "update", id: d.id(0), props: { locked: true } });
  expect(why({ op: "align", ids: [d.id(0)], x: "left" })).toContain("locked");
});
