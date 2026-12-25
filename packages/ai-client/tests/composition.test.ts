import { Engine } from "@arture/engine";
import { expect, test } from "vitest";
import { runTool } from "../src";
import { composition } from "../src/composition";

// letters are half as wide as they are tall; a comma hangs below the line
const ctx = {
  font: "",
  letterSpacing: "0px",
  measureText: (s: string) => {
    const size = Number.parseFloat(/([\d.]+)px/.exec(ctx.font)![1]!);
    return {
      width: s.length * size * 0.5,
      actualBoundingBoxAscent: size * 0.72,
      actualBoundingBoxDescent: /[,gjpqy]/.test(s) ? size * 0.2 : 0,
    };
  },
} as unknown as CanvasRenderingContext2D;

const host = { photo: () => "https://img.test/1.jpg" };
type Op = { type?: string; parentId?: string; id?: string; text?: string; props: object };
function judge(ops: Op[]) {
  const engine = new Engine();
  const page = engine.addPage(1000, 1400);
  const made = ops.map((o, i) => ({
    op: "create",
    type: o.text ? "text" : "rect",
    id: `tmp_${i}`,
    parentId: page,
    ...o,
    ...(o.text && { runs: [{ text: o.text, font: "Inter", size: 32, color: "#111111" }] }),
  }));
  const out = runTool(engine, page, "apply_ops", { label: "t", ops: made }, host) as {
    errors: unknown[];
  };
  expect(out.errors).toEqual([]);
  return composition(engine, page, ctx).map((f) => f.message);
}
const say = (text: string, x: number, y: number, size = 32, more: object = {}): Op => ({
  text,
  props: { x, y, w: 900, h: size * 1.3, size, ...more },
});
const title = say("GARDEN PARTY", 60, 80, 140);
const good = [
  title,
  say("Saturday 14 June", 60, 420, 70),
  say("3 to 6 pm", 60, 520),
  say("12 Maple Lane", 60, 1150),
  say("Call 555 0142", 60, 1192),
  { props: { x: 60, y: 640, w: 880, h: 440 } },
];

test("a page in three groups is left alone", () => {
  expect(judge(good)).toEqual([]);
});

test("ways to get in touch belong together", () => {
  const found = judge([...good, say("hello@party.example", 560, 1320)]);
  expect(found.join()).toMatch(/get in touch stand in 2 places/);
});

test("facts tipped out all over the page are too many places", () => {
  const facts = ["Games", "Cake", "Music", "Prizes", "Face paint", "Raffle", "Pony", "Tombola"];
  const found = judge([title, ...facts.map((f, i) => say(f, 60 + i * 97, 330 + i * 130))]);
  expect(found.join("\n")).toMatch(/stand in 9 separate places/);
  expect(found.join("\n")).toMatch(/none leads/);
});

test("a small title, a lone mark and an empty half are named", () => {
  const found = judge([
    say("Party", 60, 80, 60),
    say("Saturday", 60, 180),
    say("3 to 6 pm", 60, 222),
    { props: { x: 800, y: 1000, w: 40, h: 40 } },
  ]);
  expect(found.join("\n")).toMatch(/floats on its own/);
  expect(found.join("\n")).toMatch(/title "Party" takes 15% of the width/);
  expect(found.join("\n")).toMatch(/nothing stands between/);
});

test("a photo laid across the middle like a band is named", () => {
  const photo = (y: number, h: number): Op => ({
    type: "image",
    props: { asset: "photo:a", x: 0, y, w: 1000, h },
  });
  const judged = (y: number, h: number) => judge([...good.slice(0, 5), photo(y, h)]).join();
  expect(judged(600, 500)).toMatch(/band between two bands/);
  expect(judged(560, 840)).not.toMatch(/band between/);
});

test("a frame that cuts the tail off a comma is named", () => {
  const line = (h: number): Op[] => [
    { type: "frame", id: "tmp_f", props: { x: 60, y: 60, w: 800, h, clip: true } },
    { ...say("ONE, TWO", 0, 0, 100), parentId: "tmp_f" },
  ];
  expect(judge(line(140))).toEqual([]);
  expect(judge(line(88)).join()).toMatch(/cuts \d+px off the letters of "ONE, TWO"/);
});
