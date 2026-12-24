import { expect, test } from "vitest";
import { type CaptionClip, captionsOf, captionText, lengthOf, shown } from "../../src";
import { project } from "../model/fixture";

const LINES = [
  { start: 30, dur: 60, text: "one two three four" },
  { start: 90, dur: 30, text: "five six" },
];
function captioned() {
  const p = project();
  p.add();
  expect(p.run({ op: "add_captions", lines: LINES }).errors).toEqual([]);
  const all = () => captionsOf(p.tl);
  // "start+dur text" for each line
  const lines = () => all().map((c) => `${c.start}+${c.dur} ${captionText(c)}`);
  // where each word on show falls on the timeline
  const times = () =>
    Object.fromEntries(all().flatMap((c) => shown(c).map((w) => [w.text, c.start + w.from])));
  const id = (i: number) => all()[i]!.id;
  return { ...p, all, lines, times, id };
}
const near = (a: Record<string, number>, b: Record<string, number>) => {
  for (const [k, v] of Object.entries(b)) expect(a[k], k).toBeCloseTo(v, 1);
};

test("captions go on a track of their own, in front, and are one undo step", () => {
  const { tl, lines, run } = captioned();
  expect(lines()).toEqual(["30+60 one two three four", "90+30 five six"]);
  run({ op: "add_track", kind: "visual" });
  expect(tl.store.tracks().at(-1)).toMatchObject({ kind: "caption", style: { look: "plain" } });
  tl.history.undo();
  tl.history.undo();
  expect(tl.store.tracks("caption")).toEqual([]);
  tl.history.redo();
  expect(lines()).toHaveLength(2);
});

test("a trim hides words and gives them back, at either end", () => {
  const { run, lines, times, id } = captioned();
  const before = times();
  run({ op: "trim", id: id(0), edge: "start", to: 62 });
  run({ op: "trim", id: id(0), edge: "end", to: 75 });
  expect(lines()[0]).toBe("62+13 three");
  near(times(), { three: before.three! });
  run({ op: "trim", id: id(0), edge: "start", to: 30 });
  run({ op: "trim", id: id(0), edge: "end", to: 90 });
  expect(lines()[0]).toBe("30+60 one two three four");
  near(times(), before);
});

test("a split leaves every word in one half and both halves can grow back", () => {
  const { run, lines, times, id } = captioned();
  const before = times();
  // in the middle of a word
  run({ op: "split", id: id(0), at: 60 });
  const halves = lines()
    .slice(0, 2)
    .map((l) => l.split(" ").slice(1));
  expect(halves.flat()).toEqual(["one", "two", "three", "four"]);
  near(times(), before);
  run({ op: "delete", id: id(1) });
  run({ op: "trim", id: id(0), edge: "end", to: 90 });
  expect(lines()[0]).toBe("30+60 one two three four");
});

test("speed squeezes the words with the line, and back", () => {
  const { run, all, times, id } = captioned();
  const before = times();
  run({ op: "speed", id: id(0), speed: 3 });
  expect(all()[0]).toMatchObject({ dur: 20, speed: 3 });
  near(times(), { two: 30 + (before.two! - 30) / 3 });
  run({ op: "speed", id: id(0), speed: 1 });
  near(times(), before);
});

test("moving takes the words along, and never onto a picture track", () => {
  const { run, times, id } = captioned();
  const before = times();
  run({ op: "move", id: id(1), start: 100 });
  near(times(), { five: before.five! + 10 });
  const r = run({ op: "move", id: id(1), start: 200, trackId: "video-1" });
  expect(r.errors[0]?.message).toMatch(/cannot go on the visual track/);
});

test("edited words keep the times of those that stay", () => {
  const { run, times, id, lines } = captioned();
  const before = times();
  run({ op: "edit_caption", id: id(0), text: "One two tree four" });
  near(times(), { One: before.one!, two: before.two!, tree: before.three!, four: before.four! });
  run({ op: "edit_caption", id: id(0), text: "One two or tree four" });
  const now = times();
  near(now, { One: before.one!, two: before.two!, tree: before.three!, four: before.four! });
  expect(now.or).toBeGreaterThan(now.two!);
  expect(now.or).toBeLessThan(now.tree!);
  run({ op: "edit_caption", id: id(0), text: "two four" });
  near(times(), { two: before.two!, four: before.four! });
  // what a trim hides is not lost by an edit
  run({ op: "trim", id: id(0), edge: "end", to: 60 }, { op: "edit_caption", id: id(0), text: "2" });
  run({ op: "trim", id: id(0), edge: "end", to: 90 });
  expect(lines()[0]).toBe("30+60 2 four");
});

test("a line is split at a word and joined again", () => {
  const { run, lines, times, id } = captioned();
  const before = times();
  const r = run({ op: "split_caption", id: id(0), word: 2, as: "tmp_b" });
  expect(lines().map((l) => l.replace(/^\S+ /, ""))).toEqual(["one two", "three four", "five six"]);
  near(times(), before);
  run({ op: "join_caption", id: r.ids.tmp_b! }, { op: "join_caption", id: id(2) });
  expect(lines()).toEqual(["30+90 one two three four five six"]);
  near(times(), before);
  expect(run({ op: "join_caption", id: id(0) }).errors[0]?.message).toMatch(/first caption/);
  expect(run({ op: "split_caption", id: id(0), word: 6 }).errors).toHaveLength(1);
});

test("find and replace, shift and new line lengths touch every line", () => {
  const { run, lines, times } = captioned();
  const before = times();
  run({ op: "replace_in_captions", find: "THREE", with: "$& 3" });
  expect(lines()[0]).toContain("one two $& 3 four");
  expect(run({ op: "replace_in_captions", find: "zebra", with: "" }).errors).toHaveLength(1);
  run({ op: "replace_in_captions", find: "$& 3", with: "three" });
  run({ op: "remake_captions", chars: 9 });
  expect(lines().map((l) => l.replace(/^\S+ /, ""))).toEqual([
    "one two",
    "three",
    "four",
    "five six",
  ]);
  near(times(), { one: before.one!, four: before.four!, six: before.six! });
  run({ op: "shift_captions", by: -30 });
  near(times(), { one: before.one! - 30, six: before.six! - 30 });
  expect(run({ op: "shift_captions", by: -1 }).errors[0]?.message).toMatch(/0 frames earlier/);
  run({ op: "shift_captions", by: 50, from: 60 });
  near(times(), { one: before.one! - 30, six: before.six! + 20 });
});

test("one style for all, checked, and a line may only have its own place", () => {
  const { tl, run, id, all } = captioned();
  const style = () => tl.store.tracks("caption")[0]!.style!;
  run({ op: "caption_style", props: { look: "highlight", size: 80 } });
  expect(style()).toMatchObject({ look: "highlight", size: 80, font: "Geist" });
  const bad = run(
    { op: "caption_style", props: { glow: 1 } },
    { op: "caption_style", props: { look: "neon" } },
    { op: "update", id: id(0), props: { size: 20 } },
  );
  expect(bad.errors).toHaveLength(3);
  expect(bad.errors[0]!.message).toMatch(/no glow; they have look/);
  run({ op: "update", id: id(0), props: { y: 0 } });
  expect(all()[0]).toMatchObject({ y: 0 });
  run({ op: "update", id: id(0), props: { y: null } });
  expect(all()[0]!.y).toBeUndefined();
});

test("lines that clash are refused, or replace what was there", () => {
  const { run, lines } = captioned();
  const line = { start: 40, dur: 20, text: "over" };
  expect(run({ op: "add_captions", lines: [line] }).errors[0]?.message).toMatch(/already have/);
  expect(lines()).toHaveLength(2);
  expect(
    run({ op: "add_captions", lines: [line], style: { size: -1 }, replace: true }),
  ).toMatchObject({ applied: 0 });
  expect(lines()).toHaveLength(2);
  run({
    op: "add_captions",
    replace: true,
    lines: [
      { start: 50, dur: 40, text: "second" },
      { start: 0, words: [{ text: "first", from: 0, to: 80 }] },
    ],
  });
  expect(lines()).toEqual(["0+50 first", "50+40 second"]);
  expect(run({ op: "add_captions", lines: [{ start: 200, text: "no end" }] }).errors).toHaveLength(
    1,
  );
});

test("captions past the footage do not make the film longer", () => {
  const { tl, run } = captioned();
  run({ op: "add_captions", lines: [{ start: 290, dur: 90, text: "late" }] });
  expect(tl.store.end).toBe(300);
  expect(lengthOf(tl.store.cut())).toBe(300);
});

test("the last caption takes its track with it", () => {
  const { tl, run, all } = captioned();
  run(...all().map((c: CaptionClip) => ({ op: "delete" as const, id: c.id })));
  expect(tl.store.tracks("caption")).toEqual([]);
});
