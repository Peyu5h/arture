import { describe, expect, test } from "vitest";
import {
  captionsOf,
  captionsWithout,
  captionText,
  endOf,
  shown,
  sourceAt,
  type TimelineOpInput,
  Words,
} from "../../src";
import { project } from "../model/fixture";

// four words of ten frames each
const line = (start: number, name: string) => ({
  start,
  dur: 40,
  words: [1, 2, 3, 4].map((n) => ({ text: name + n, from: n * 10 - 10, to: n * 10 })),
});

// three clips of a hundred frames, and a line over the first cut
function captioned(lines = [line(20, "a"), line(80, "b"), line(140, "c"), line(220, "d")]) {
  const p = project();
  const [a, b, c] = [0, 100, 200].map((start) =>
    p.add({ start, dur: 100, props: { asset: "v", in: start / 2 } }),
  ) as [string, string, string];
  p.run({ op: "add_captions", lines });
  p.tl.history.manager.clear();
  // "start+dur text" for each line
  const said = () => captionsOf(p.tl).map((x) => `${x.start}+${x.dur} ${captionText(x)}`);
  const at = (word: string) =>
    captionsOf(p.tl).flatMap((x) =>
      shown(x).flatMap((w) => (w.text === word ? x.start + w.from : [])),
    )[0];
  // does it, looks, and expects one undo to bring everything back
  const does = (...ops: TimelineOpInput[]) => {
    const before = said();
    expect(p.run(...ops).errors).toEqual([]);
    const now = said();
    p.tl.history.undo();
    expect(said()).toEqual(before);
    p.tl.history.redo();
    return now;
  };
  return { ...p, a, b, c, said, at, does };
}
const ALL = ["20+40 a1 a2 a3 a4", "80+40 b1 b2 b3 b4", "140+40 c1 c2 c3 c4", "220+40 d1 d2 d3 d4"];

describe("captions follow the footage", () => {
  test("a clip deleted with its gap takes its words and brings the later ones along", () => {
    const { b, does } = captioned();
    expect(does({ op: "delete", id: b, ripple: true })).toEqual([
      ALL[0],
      "80+20 b1 b2",
      "120+40 d1 d2 d3 d4",
    ]);
  });

  test("a pause cut out of the middle of a line leaves one line", () => {
    const { b, does, at } = captioned();
    const cut: TimelineOpInput[] = [
      { op: "split", id: b, at: 150, as: "tmp_1" },
      { op: "split", id: "tmp_1", at: 165, as: "tmp_2" },
      { op: "delete", id: "tmp_1", ripple: true },
    ];
    // c2 is gone, and c3, which lost less than half of itself, is not
    expect(does(...cut)).toEqual([...ALL.slice(0, 2), "140+25 c1 c3 c4", "205+40 d1 d2 d3 d4"]);
    expect([at("c1"), at("c3"), at("c4")]).toEqual([140, 150, 155]);
  });

  test("trims that close up", () => {
    const { a, b, does, said, tl } = captioned();
    expect(does({ op: "trim", id: a, edge: "end", to: 40, ripple: true })).toEqual([
      "20+20 a1 a2",
      "40+20 b3 b4",
      "80+40 c1 c2 c3 c4",
      "160+40 d1 d2 d3 d4",
    ]);
    tl.history.undo();
    expect(does({ op: "trim", id: b, edge: "start", to: 150, ripple: true })).toEqual([
      ALL[0],
      "80+20 b1 b2",
      "100+30 c2 c3 c4",
      "170+40 d1 d2 d3 d4",
    ]);
    tl.history.undo();
    expect(said()).toEqual(ALL);
  });

  test("a clip made longer keeps what is said over it in time", () => {
    const { b, does, at, tl } = captioned();
    // a line waits a moment at the cut
    expect(does({ op: "trim", id: b, edge: "start", to: 90, ripple: true })).toEqual([
      ALL[0],
      "80+50 b1 b2 b3 b4",
      "150+40 c1 c2 c3 c4",
      "230+40 d1 d2 d3 d4",
    ]);
    expect([at("b2"), at("b3")]).toEqual([90, 110]);
    tl.history.undo();
    // and is two lines over a longer time
    expect(does({ op: "trim", id: b, edge: "start", to: 60, ripple: true })).toEqual([
      ALL[0],
      "80+20 b1 b2",
      "140+20 b3 b4",
      "180+40 c1 c2 c3 c4",
      "260+40 d1 d2 d3 d4",
    ]);
  });

  test("a clip at another speed is said at that speed", () => {
    const { b, does, at } = captioned();
    expect(does({ op: "speed", id: b, speed: 2, ripple: true })).toEqual([
      ALL[0],
      "80+30 b1 b2 b3 b4",
      "120+20 c1 c2 c3 c4",
      "170+40 d1 d2 d3 d4",
    ]);
    expect([at("b2"), at("b3"), at("b4"), at("c2")]).toEqual([90, 100, 105, 125]);
  });

  test("a clip moved between others takes its words with it", () => {
    const { a, c, does, tl } = captioned();
    expect(does({ op: "move", id: c, start: 100, insert: true })).toEqual([
      ALL[0],
      "80+20 b1 b2",
      "120+40 d1 d2 d3 d4",
      "200+20 b3 b4",
      "240+40 c1 c2 c3 c4",
    ]);
    tl.history.undo();
    expect(does({ op: "move", id: a, start: 300, insert: true })).toEqual([
      "0+20 b3 b4",
      "40+40 c1 c2 c3 c4",
      "120+40 d1 d2 d3 d4",
      "220+40 a1 a2 a3 a4",
      "280+20 b1 b2",
    ]);
  });

  test("something put in between pushes the later words along", () => {
    const { add, said, run } = captioned();
    add({ type: "image", props: { asset: "i" }, start: 100, dur: 90, insert: true });
    const now = [ALL[0], "80+20 b1 b2", "190+20 b3 b4", "230+40 c1 c2 c3 c4", "310+40 d1 d2 d3 d4"];
    expect(said()).toEqual(now);
    // one that has no room there leaves everything alone
    const id = add({ type: "image", props: { asset: "i" }, start: 500, dur: 30 });
    expect(run({ op: "move", id, start: 50, insert: true }).errors).toHaveLength(1);
    expect(said()).toEqual(now);
  });

  test("plain splits, deletes and moves leave captions exactly where they were", () => {
    const { a, b, c, run, tl } = captioned();
    const all = () => JSON.stringify(captionsOf(tl));
    const before = all();
    // two pauses cut out of the footage by hand, as a batch that places captions itself does
    const r = run(
      { op: "split", id: a, at: 30, as: "tmp_1" },
      { op: "split", id: "tmp_1", at: 50, as: "tmp_2" },
      { op: "delete", id: "tmp_1" },
      { op: "move", id: "tmp_2", start: 30 },
      { op: "split", id: b, at: 150, as: "tmp_3" },
      { op: "move", id: b, start: 80 },
      { op: "split", id: "tmp_3", at: 170, as: "tmp_4" },
      { op: "delete", id: "tmp_3" },
      { op: "move", id: "tmp_4", start: 130 },
      { op: "move", id: c, start: 160 },
    );
    expect(r).toMatchObject({ applied: 10, errors: [] });
    expect(all()).toBe(before);
  });

  test("several stretches taken out at once are the same as one after another", () => {
    const { b, run, tl } = captioned();
    const now = captionsWithout(captionsOf(tl), [
      [100, 125],
      [150, 200],
    ]);
    run(
      { op: "split", id: b, at: 125, as: "tmp_1" },
      { op: "split", id: "tmp_1", at: 150, as: "tmp_2" },
      { op: "delete", id: "tmp_2", ripple: true },
      { op: "delete", id: b, ripple: true },
    );
    expect(captionsOf(tl)).toEqual(now);
    expect(now.map((c) => `${c.start}+${c.dur} ${captionText(c)}`)).toEqual([
      ALL[0],
      "80+20 b1 b2",
      "115+10 c1",
      "145+40 d1 d2 d3 d4",
    ]);
  });

  test("nothing moves for a gap left open, another track or a plain move", () => {
    const { a, c, add, run, said, tl } = captioned();
    run({ op: "add_track", kind: "visual", as: "tmp_over" });
    const over = tl.store.tracks("visual")[1]!.id;
    const text = [0, 100].map((start) =>
      add({ type: "text", trackId: over, start, dur: 100, props: { text: "x" } }),
    );
    const song = add({ type: "audio", props: { asset: "a" }, dur: 200 });
    add({ type: "audio", props: { asset: "a" }, start: 200, dur: 90 });
    run({ op: "trim", id: text[0]!, edge: "end", to: 30, ripple: true });
    run({ op: "move", id: text[1]!, start: 0, insert: true });
    run({ op: "delete", id: text[0]!, ripple: true });
    run({ op: "trim", id: song, edge: "start", to: 90, ripple: true });
    run({ op: "delete", id: song, ripple: true });
    expect(said()).toEqual(ALL);
    run({ op: "move", id: c, start: 400 });
    run({ op: "speed", id: a, speed: 2 });
    run({ op: "delete", id: a });
    expect(said()).toEqual(ALL);
  });
});

describe("a gap that closes takes no words", () => {
  const open = (...lines: ReturnType<typeof line>[]) => {
    const p = captioned(lines);
    p.run({ op: "delete", id: p.b });
    return p.does({ op: "close_gap", trackId: "video-1", at: 150 });
  };
  test("a line stays with the clip under it", () => {
    // over the end of the first clip, and over the start of the one that comes closer
    expect(open(line(80, "a"), line(230, "b"))).toEqual([
      "80+40 a1 a2 a3 a4",
      "130+40 b1 b2 b3 b4",
    ]);
    expect(open(line(20, "a"), line(180, "b"))).toEqual(["20+40 a1 a2 a3 a4", "80+40 b1 b2 b3 b4"]);
  });
  test("two that meet give way at the cut", () => {
    expect(open(line(80, "a"), line(180, "b"))).toEqual(["80+20 a1 a2", "100+20 b3 b4"]);
  });
  test("one over all of it stays whole", () => {
    const words = [
      { text: "before", from: 0, to: 10 },
      { text: "in", from: 60, to: 70 },
      { text: "after", from: 120, to: 130 },
    ];
    expect(open({ start: 85, dur: 130, words })).toEqual(["85+30 before in after"]);
  });
});

// the frame of the source each word was said over is still under it after any edit, and a word
// goes only when its frame does
test.each([1, 2, 3, 4, 5, 6, 7, 8])("words keep their footage, whatever is cut (%i)", (seed) => {
  const { tl, run, add } = project();
  let s = seed;
  const r = (n: number) => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return Math.floor((s / 4294967296) * n);
  };
  add();
  run({
    op: "add_captions",
    lines: Array.from({ length: 10 }, (_, i) => ({
      start: i * 30,
      dur: 28,
      words: [0, 1, 2, 3].map((n) => ({ text: `w${i}-${n}`, from: n * 7, to: n * 7 + 6 })),
    })),
  });
  const main = () => tl.store.clips("video-1");
  const over = () => {
    let free = 0;
    return new Map(
      captionsOf(tl).flatMap((c) => {
        expect(c.start).toBeGreaterThanOrEqual(free);
        free = endOf(c);
        expect(Words.safeParse(c.words).success).toBe(true);
        return shown(c).map((w): [string, number] => {
          const at = c.start + (w.from + w.to) / 2;
          const clip = main().find((x) => x.start <= at && at < endOf(x));
          return [w.text, clip && "in" in clip ? sourceAt(clip, at) : Number.NaN];
        });
      }),
    );
  };
  const first = over();
  for (let i = 0; i < 40; i++) {
    const clips = main();
    const c = clips[r(clips.length)]!;
    const inside = c.start + 1 + r(Math.max(1, c.dur - 1));
    const all: TimelineOpInput[] = [
      { op: "split", id: c.id, at: inside },
      { op: "split", id: c.id, at: inside },
      { op: "trim", id: c.id, edge: r(2) ? "start" : "end", to: inside, ripple: true },
      { op: "move", id: c.id, start: clips[r(clips.length)]!.start, insert: true },
      { op: "speed", id: c.id, speed: [0.5, 1, 1.5, 2][r(4)]!, ripple: true },
      ...(clips.length > 3 ? [{ op: "delete" as const, id: c.id, ripple: true }] : []),
    ];
    const op = all[r(all.length)]!;
    run(op);
    const now = over();
    const left = main().map((x) => ("in" in x ? [x.in, sourceAt(x, endOf(x))] : [0, 0]));
    for (const [word, was] of first) {
      const at = now.get(word);
      // whole frames at other speeds leave a little play
      if (at !== undefined) expect(Math.abs(at - was), `${word} ${i} ${op.op}`).toBeLessThan(4);
      else
        expect(
          left.some(([a, b]) => was > a! + 4 && was < b! - 4),
          `${word} lost at ${i} by ${op.op}`,
        ).toBe(false);
    }
  }
});
