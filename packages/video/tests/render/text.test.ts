import { describe, expect, it } from "vitest";
import { type ClipOf, motionAt, TextClip } from "../../src";
import type { Ctx } from "../../src/render/compose";
import { block, drawWords } from "../../src/render/text";
import { project } from "../model/fixture";

// ten wide for every letter, and a list of what was drawn how strongly
function paper() {
  const drawn: { text: string; x: number; y: number; alpha: number }[] = [];
  const stack: number[] = [];
  let y = 0;
  const ctx = {
    globalAlpha: 1,
    measureText: (s: string) => ({
      width: s.length * 10,
      fontBoundingBoxAscent: 8,
      fontBoundingBoxDescent: 2,
    }),
    fillText: (text: string, x: number, at: number) =>
      drawn.push({ text, x, y: y + at, alpha: ctx.globalAlpha }),
    translate: (_: number, by: number) => {
      y += by;
    },
    scale() {},
    beginPath() {},
    roundRect() {},
    fill() {},
    save: () => stack.push(ctx.globalAlpha),
    restore: () => {
      ctx.globalAlpha = stack.pop()!;
    },
  };
  return { ctx: ctx as unknown as Ctx & typeof ctx, drawn };
}

const clip = (over: Partial<ClipOf<"text">>) =>
  TextClip.parse({
    id: "t",
    type: "text",
    trackId: "x",
    start: 0,
    dur: 100,
    text: "One two three",
    ...over,
  });
function frame(c: ClipOf<"text">, at: number) {
  const { ctx, drawn } = paper();
  drawWords(ctx, c, at);
  return drawn;
}
const said = (c: ClipOf<"text">, at: number) =>
  frame(c, at)
    .map((d) => d.text)
    .join("");

describe("entrances and exits", () => {
  it("run at either end and leave the middle alone", () => {
    const c = clip({ enter: { type: "rise", dur: 10 }, exit: { type: "pop", dur: 20 } });
    expect(motionAt(c, 5)).toEqual({ type: "rise", p: 0.5, leaving: false });
    expect(motionAt(c, 50)).toBeNull();
    expect(motionAt(c, 90)).toEqual({ type: "pop", p: 0.5, leaving: true });
  });

  it("fit a clip shorter than both", () => {
    const c = clip({ dur: 12, enter: { type: "fade", dur: 10 }, exit: { type: "fade", dur: 20 } });
    expect(motionAt(c, 9)).toMatchObject({ p: 0.9, leaving: false });
    expect(motionAt(c, 11)).toMatchObject({ p: 0.5, leaving: true });
  });

  it("types letter by letter, each where it will stay", () => {
    const c = clip({ enter: { type: "type-on", dur: 11 } });
    expect([0, 4, 7, 11].map((at) => said(c, at))).toEqual([
      "",
      "Onet",
      "Onetwot",
      "One two three".replaceAll(" ", ""),
    ]);
    const [end, half] = [frame(c, 50), frame(c, 7)];
    expect(half.map((d) => d.x)).toEqual(end.slice(0, half.length).map((d) => d.x));
  });

  it("types whole letters, not halves of them", () => {
    const c = clip({ text: "क्षि👩‍🚀", enter: { type: "type-on", dur: 2 } });
    expect(said(c, 1)).toBe("क्षि");
  });

  it("brings words in one after another", () => {
    const c = clip({ enter: { type: "words", dur: 20 } });
    const strong = frame(c, 8).map((d) => d.alpha);
    expect(strong[0]).toBeGreaterThan(strong[1]!);
    expect(strong[1]).toBeGreaterThan(strong[2] ?? 0);
    expect(frame(c, 19.9).every((d) => d.alpha > 0.99)).toBe(true);
  });

  it("brings lines in one after another and takes the first away first", () => {
    const by = { type: "fade", by: "line", dur: 20 } as const;
    const c = clip({ text: "One\ntwo\nthree", enter: by, exit: by });
    const [first, , third] = frame(c, 8).map((d) => d.alpha);
    expect(first).toBeGreaterThan(third ?? 0);
    const out = frame(c, 92);
    expect(out.at(-1)!.alpha).toBeGreaterThan(out[0]!.alpha);
  });

  it("holds words by the side they are anchored to", () => {
    const { ctx } = paper();
    const at = (text: string, anchor?: "left" | "bottom-right") => {
      const c = clip({ text, ...(anchor && { anchor }) });
      const { width, height, dx, dy } = block(ctx, c);
      return [dx - width / 2, dy + height / 2].map((n) => n + 0);
    };
    expect(at("Hi", "left")[0]).toBe(0);
    expect(at("Hello there", "left")[0]).toBe(0);
    expect(at("Hello there", "bottom-right")[1]).toBe(0);
    expect(at("Hi")[0]).toBe(-10);
  });

  it("rises into place and leaves upwards", () => {
    const c = clip({ enter: { type: "rise", dur: 10 }, exit: { type: "rise", dur: 10 } });
    const y = (at: number) => frame(c, at)[0]!.y;
    expect(y(2)).toBeGreaterThan(y(50));
    expect(y(98)).toBeLessThan(y(50));
  });
});

it("stay at the outer ends when a text is split", () => {
  const { tl, run, add } = project();
  const enter = { type: "rise", dur: 10 };
  const exit = { type: "fade", dur: 8 };
  const id = add({ type: "text", dur: 90, props: { text: "Hi", enter, exit } });
  const r = run({ op: "split", id, at: 40, as: "tmp_b" });
  expect(tl.store.clip(id)).toMatchObject({ enter });
  expect(tl.store.clip(id)).not.toHaveProperty("exit");
  expect(tl.store.clip(r.ids.tmp_b!)).toMatchObject({ exit });
  expect(tl.store.clip(r.ids.tmp_b!)).not.toHaveProperty("enter");
});
