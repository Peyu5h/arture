import { type CaptionClip, captionText } from "@arture/video";
import { expect, it } from "vitest";
import { editTimeline, outline } from "../../src/video";
import { edit } from "./fixture";

// two lines over the talk: one goes on through the pause from 3 to 4.2, one is said after it
function said() {
  const e = edit();
  const word = (text: string, from: number, to: number) => ({ text, from: from * 30, to: to * 30 });
  e.run({
    op: "add_captions",
    lines: [
      { start: 30, words: [word("We", 0, 1), word("build", 1, 2), word("boats", 3.5, 4.5)] },
      { start: 180, words: [word("by", 0, 0.5), word("hand", 0.5, 1)] },
    ],
  });
  const lines = () => e.tl.store.clips("captions") as CaptionClip[];
  const run = (...ops: object[]) => editTimeline(e.tl, { label: "x", ops }, e.host);
  return { ...e, lines, run };
}

it("reads captions as lines of what is said", () => {
  const { tl, host, lines } = said();
  const text = outline(tl, host);
  expect(text).toContain(`captions (caption; {"size":65})
  ${lines()[0]!.id} caption "We build boats" 1 to 5.5
  ${lines()[1]!.id} caption "by hand" 6 to 7`);
});

it("keeps lines whole and in time with the sound when pauses are cut", () => {
  const { run, lines } = said();
  expect(run({ op: "cut", ranges: [[3.1, 4.1]] })).toMatchObject({ ok: true });
  const [first, second] = lines();
  expect([first!.start, first!.dur, second!.start]).toEqual([30, 105, 150]);
  expect(first!.words.map((w) => [w.text, w.from, w.to])).toEqual([
    ["We", 0, 30],
    ["build", 30, 60],
    ["boats", 75, 105],
  ]);
  // what is no longer heard is no longer written
  run({ op: "cut", ranges: [[2, 3.1]] });
  expect(lines().map(captionText)).toEqual(["We boats", "by hand"]);
  run({ op: "cut", ranges: [[3.5, 6]] });
  expect(lines().map(captionText)).toEqual(["We boats"]);
});

it("changes their words, look and place, and takes them along to another shape and pace", () => {
  const { tl, run, lines } = said();
  const id = lines()[1]!.id;
  const r = run(
    { op: "edit_caption", id, text: "all by hand" },
    { op: "caption_style", look: "boxed", size: 80, y: 0.5 },
    { op: "shift_captions", by: 0.5 },
  );
  expect(r).toMatchObject({ ok: true });
  expect(lines().map((c) => [captionText(c), c.start])).toEqual([
    ["We build boats", 45],
    ["all by hand", 195],
  ]);
  const style = () => tl.store.track("captions")!.style!;
  expect(style()).toMatchObject({ look: "boxed", size: 80, y: 0.5 });
  run({ op: "resize", w: 1080, h: 1920 });
  expect(style()).toMatchObject({ look: "boxed", size: 100, y: 0.5 });
  expect(run({ op: "pace", by: 2 })).toMatchObject({ ok: true });
  expect(lines()[1]).toMatchObject({ start: 98, dur: 15, speed: 2 });
  // times in what goes wrong are in seconds as well
  expect(run({ op: "shift_captions", by: -9 })).toMatchObject({
    errors: [{ op: 1, error: "these captions can move 0.77 s earlier at most, not 9 s" }],
  });
  expect(run({ op: "caption_style", props: { glow: 1 } })).toMatchObject({
    errors: [{ error: expect.stringContaining("captions have no glow") }],
  });
});
