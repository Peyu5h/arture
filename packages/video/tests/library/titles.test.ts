import { describe, expect, it } from "vitest";
import { TITLES, writeTitle } from "../../src/library";
import { cutOf, lengthIn, partsOf, rowsFor } from "../../src/library/write";
import type { Ctx } from "../../src/render/compose";
import { clipSize, layersAt } from "../../src/render/compose";
import { project } from "../model/fixture";

const SIZES = [
  { w: 1920, h: 1080 },
  { w: 1080, h: 1080 },
  { w: 1080, h: 1920 },
];
// letters as wide as those of the widest of the faces the titles are set in
const ruler = {
  save() {},
  restore() {},
  measureText(this: { font: string; letterSpacing: string }, s: string) {
    const size = Number(/([\d.]+)px/.exec(this.font)?.[1] ?? 10);
    const wide = this.font.includes("Black") ? 0.66 : this.font.includes("Anton") ? 0.45 : 0.54;
    return {
      width: s.length * (size * wide + (Number.parseFloat(this.letterSpacing) || 0)),
      fontBoundingBoxAscent: size * 0.9,
      fontBoundingBoxDescent: size * 0.25,
    };
  },
} as unknown as Ctx;

describe.each(TITLES)("$name", (title) => {
  it("is described, goes in and comes out in one step", () => {
    expect(title.about.length).toBeGreaterThan(30);
    const { tl, run } = project();
    const r = run(...writeTitle(tl, title, { start: 30 }));
    expect(r.errors).toEqual([]);
    const clips = [...tl.store.allClips()];
    expect(clips.length).toBe(partsOf(title, tl.store.project).length);
    expect(Math.min(...clips.map((c) => c.start))).toBe(30);
    expect(tl.store.end).toBe(30 + lengthIn(title, 30));
    if (clips.length > 1) expect(new Set(clips.map((c) => c.group)).size).toBe(1);
    tl.history.undo();
    expect([...tl.store.allClips()]).toEqual([]);
    expect(tl.store.tracks("visual")).toHaveLength(1);
  });

  it.each(SIZES)("keeps its words inside $w by $h", (size) => {
    const frame = { ...size, fps: 30 };
    const cut = cutOf(partsOf(title, frame), frame);
    const dur = lengthIn(title, 30);
    for (const at of [0, 0.5, 1].map((p) => Math.round(p * (dur - 1))))
      expect(layersAt(cut, at).length).toBeGreaterThan(0);
    for (const c of cut.tracks.flatMap((t) => t.clips)) {
      if (c.type !== "text") continue;
      const s = clipSize(ruler, c, cut.project);
      expect(Math.abs(c.x + s.dx) + s.w / 2, c.text).toBeLessThanOrEqual(size.w / 2);
      expect(Math.abs(c.y + s.dy) + s.h / 2, c.text).toBeLessThanOrEqual(size.h / 2);
    }
  });
});

it("goes in front of what is there and uses the rows that are free", () => {
  const { tl, run, add } = project();
  add({ dur: 90 });
  add({ type: "text", dur: 30, start: 100, props: { text: "later" } });
  const title = TITLES.find((t) => t.id === "name-bar")!;
  expect(rowsFor(tl, 2, 0, 60)).toMatchObject({ ids: ["n2", "tmp_row1"] });
  expect(rowsFor(tl, 1, 90, 60).ids).toEqual(["tmp_row0"]);
  run(...writeTitle(tl, title, { start: 0, dur: 60, words: ["Ana Reyes"], at: { x: 0, y: 0 } }));
  const words = [...tl.store.allClips()].filter((c) => c.type === "text" && c.group);
  expect(words.map((c) => c.type === "text" && c.text)).toEqual(["Ana Reyes", "Furniture maker"]);
  expect(words[0]).toMatchObject({ x: 0, y: 0 });
});
