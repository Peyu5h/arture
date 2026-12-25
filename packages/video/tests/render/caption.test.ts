import { expect, test } from "vitest";
import {
  applyOps,
  type CaptionClip,
  CaptionStyle,
  captionsOf,
  type TimelineOpInput,
} from "../../src";
import { captionBox, captionsAt, drawCaption } from "../../src/render/caption";
import type { Ctx } from "../../src/render/compose";
import { project } from "../model/fixture";

// ten wide for every letter, and a list of what was written where in which colour
function paper() {
  const drawn: { text: string; x: number; colour: string }[] = [];
  const boxes: { x: number; w: number }[] = [];
  const ctx = {
    globalAlpha: 1,
    fillStyle: "",
    measureText: (s: string) => ({ width: s.length * 10 }),
    fillText: (text: string, x: number) => drawn.push({ text, x, colour: ctx.fillStyle }),
    roundRect: (x: number, _y: number, w: number) => boxes.push({ x, w }),
    strokeText() {},
    translate() {},
    scale() {},
    beginPath() {},
    fill() {},
    clip() {},
    save() {},
    restore() {},
  };
  return { ctx: ctx as unknown as Ctx, drawn, boxes };
}

const FRAME = { w: 1000, h: 2000, fps: 30 };
const clip = (text: string, over: Partial<CaptionClip> = {}): CaptionClip => ({
  id: "c",
  type: "caption",
  trackId: "t",
  start: 0,
  dur: text.split(" ").length * 10,
  fadeIn: 0,
  fadeOut: 0,
  speed: 1,
  words: text.split(" ").map((t, i) => ({ text: t, from: i * 10, to: i * 10 + 10 })),
  ...over,
});
function frame(c: CaptionClip, style: Partial<CaptionStyle>, at: number) {
  const p = paper();
  drawCaption(p.ctx, FRAME, CaptionStyle.parse({ size: 20, ...style }), c, at);
  return { said: p.drawn.map((d) => d.text).join(" "), ...p };
}

test("only words inside the clip are written, one of them in the one word look", () => {
  const c = clip("one two three four", { dur: 30 });
  expect(frame(c, {}, 5).said).toBe("one two three");
  expect(frame(c, { look: "big" }, 5).said).toBe("ONE TWO THREE");
  expect(frame(c, { look: "one-word" }, 12.5).said).toBe("two");
  expect(frame({ ...c, words: c.words.slice(1) }, { look: "one-word" }, 5).said).toBe("");
});

test("the box travels to the word being said and the letters under it stay readable", () => {
  const c = clip("one two three four");
  const at = (t: number) => frame(c, { look: "highlight" }, t).boxes[0]!;
  const [first, then] = [at(9.5), at(19.5)];
  // from one to two, each three letters wide with a space between
  expect(then.x - first.x).toBeCloseTo(40);
  expect(at(10.5).x).toBeGreaterThan(first.x);
  expect(at(10.5).x).toBeLessThan(then.x);
  const colours = new Set(frame(c, { look: "highlight" }, 15).drawn.map((d) => d.colour));
  expect(colours).toEqual(new Set(["#ffffff", "#111111"]));
});

test("right to left words are found from the right", () => {
  const c = clip("صباح الخير يا");
  const { boxes, drawn } = frame(c, { look: "highlight" }, 9.5);
  const first = drawn.find((d) => d.text === "صباح")!;
  expect(boxes[0]!.x).toBeLessThan(first.x);
  expect(boxes[0]!.x + boxes[0]!.w).toBeGreaterThan(first.x + 40);
  expect(first.x).toBe(Math.max(...drawn.map((d) => d.x)));
});

test("latin words among right to left ones are read from the left", () => {
  const c = clip("شاهد Night Market (اليوم)");
  const { drawn } = frame(c, { look: "highlight" }, 15);
  const row = drawn.slice(0, 6).toSorted((a, b) => a.x - b.x);
  // brackets face the words they hold
  expect(row.map((d) => d.text)).toEqual(["(", "اليوم", ")", "Night", "Market", "شاهد"]);
  const box = (t: number) => frame(c, { look: "highlight" }, t).boxes[0]!;
  for (const [t, word] of [
    [19.5, "Night"],
    [29.5, "Market"],
  ] as const) {
    const { x } = drawn.find((d) => d.text === word)!;
    expect(box(t).x).toBeLessThan(x);
    expect(box(t).x + box(t).w).toBeGreaterThan(x + word.length * 10);
    expect(box(t).w).toBeLessThan(word.length * 10 + 10);
  }
});

test("the words stay between the safe margins whatever they are", () => {
  const { ctx } = paper();
  const box = (text: string, style: Partial<CaptionStyle>, over: Partial<CaptionClip> = {}) =>
    captionBox(ctx, FRAME, CaptionStyle.parse({ size: 20, ...style }), clip(text, over), 5)!;
  for (const [x, y] of [
    [0, 0],
    [1, 1],
    [0.5, 0.8],
  ] as const) {
    const b = box("some words here", { x, y, margin: 0.1 });
    expect(b.x).toBeGreaterThanOrEqual(100 - 1e-6);
    expect(b.y).toBeGreaterThanOrEqual(200 - 1e-6);
    expect(b.x + b.w).toBeLessThanOrEqual(900 + 1e-6);
    expect(b.y + b.h).toBeLessThanOrEqual(1800 + 1e-6);
  }
  expect(box("x".repeat(150), { margin: 0.1 }).w).toBeCloseTo(800);
  // a line of its own place, in the style of the rest
  expect(box("words", { y: 1 }, { y: 0 }).y).toBeCloseTo(160);
});

test("the rows of a caption are about as long as each other", () => {
  // twenty letters fit a row, so a plain wrap would leave the last word alone
  const { ctx } = paper();
  const style = CaptionStyle.parse({ size: 20, margin: 0.4 });
  const box = captionBox(ctx, FRAME, style, clip("aaaa bbbb cccc dddd eeee"), 5)!;
  expect(box.w).toBeCloseTo(140);
  expect(box.h).toBeCloseTo(2 * 20 * 1.2, -1);
});

test("a comma never begins a row", () => {
  const style = { size: 20, margin: 0.4 };
  for (const text of [
    "Come in October, bring a coat,",
    "aaaaaaaaaaaaaaaa, bb",
    "one, two, three, four",
  ]) {
    const { said } = frame(clip(text), style, 5);
    const rows = new Map<number, string>();
    const p = paper();
    p.ctx.fillText = (t: string, _x: number, y: number) => rows.set(y, (rows.get(y) ?? "") + t);
    drawCaption(p.ctx, FRAME, CaptionStyle.parse(style), clip(text), 5);
    expect(said.replace(/ /g, "")).toBe(text.replace(/ /g, ""));
    expect(rows.size).toBeGreaterThan(1);
    for (const row of rows.values()) expect(row).toMatch(/^\w/);
  }
});

test("a caption is on show from its first frame to its last, unless its track is hidden", () => {
  const { tl } = project();
  const run = (...ops: TimelineOpInput[]) => applyOps(tl, { label: "t", ops });
  run({ op: "add_captions", lines: [{ start: 10, dur: 20, text: "hello" }] });
  const on = (f: number) => captionsAt(tl.store.cut(), f).length;
  expect([9, 10, 29, 30].map(on)).toEqual([0, 1, 1, 0]);
  run({ op: "track", id: captionsOf(tl)[0]!.trackId, props: { hidden: true } });
  expect(on(10)).toBe(0);
});
