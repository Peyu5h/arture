import { describe, expect, it } from "vitest";
import { joinAt, joinInto } from "../../src";
import { segments } from "../../src/media/mix";
import { layersAt } from "../../src/render/compose";
import { project } from "./fixture";

const PER = 1600;

function pair(dur = 20, lengths = [100, 60]) {
  const p = project();
  const a = p.add({ dur: lengths[0]! });
  const b = p.add({ dur: lengths[1]!, props: { asset: "v", in: 40 } });
  const set = (id: string, d = dur) =>
    p.run({ op: "update", id, props: { transition: { type: "push", dur: d } } });
  expect(set(b).errors).toEqual([]);
  const join = (id = b) => {
    const { trackId } = p.tl.store.clip(id)!;
    const clips = p.tl.store.clips(trackId);
    const j = joinInto(
      clips,
      clips.findIndex((c) => c.id === id),
    );
    return j && [j.from, j.dur];
  };
  const kept = (id = b) => "transition" in p.tl.store.clip(id)! && !!p.tl.store.get(id);
  return { ...p, a, b, set, join, kept };
}

describe("a transition", () => {
  it("is centred on the cut and takes at most half of each clip", () => {
    expect(pair(20).join()).toEqual([90, 20]);
    expect(pair(21).join()).toEqual([90, 21]);
    expect(pair(500).join()).toEqual([70, 60]);
    expect(pair(500, [8, 60]).join()).toEqual([4, 8]);
  });

  it("never meets the next one on the same clip", () => {
    const p = pair(500, [100, 31]);
    const c = p.add({ dur: 200 });
    p.set(c, 500);
    const clips = p.tl.store.clips("video-1");
    const [one, two] = [joinInto(clips, 1)!, joinInto(clips, 2)!];
    expect(one.from + one.dur).toBeLessThanOrEqual(two.from);
  });

  it("shows both clips while it runs and one on either side", () => {
    const { tl, a, b } = pair(20);
    const at = (f: number) =>
      layersAt(tl.store.cut(), f).map((l) =>
        l.join ? [l.join.out.id, l.join.into.id] : l.clip.id,
      );
    expect([at(89), at(90), at(109), at(110)]).toEqual([[a], [[a, b]], [[a, b]], [b]]);
    expect(joinAt(tl.store.clips("video-1"), 0, 89)).toBeNull();
  });

  it("says so when there is nothing to change from", () => {
    const { set, a } = pair();
    expect(set(a).errors[0]!.message).toContain("no clip touches the start");
  });

  it("follows trims that keep the cut closed, and gives its length back", () => {
    const { run, a, b, join } = pair(40);
    run({ op: "trim", id: a, edge: "end", to: 10, ripple: true });
    expect(join()).toEqual([5, 10]);
    run({ op: "trim", id: a, edge: "end", to: 100, ripple: true });
    expect(join()).toEqual([80, 40]);
    run({ op: "trim", id: b, edge: "end", to: 120 });
    expect(join()).toEqual([90, 20]);
  });

  it("goes when the clips stop touching, and undo brings it back in the same step", () => {
    for (const op of [
      { op: "trim", id: "n1", edge: "end", to: 90 },
      { op: "move", id: "n2", start: 300 },
      { op: "delete", id: "n1", ripple: true },
      { op: "move", id: "n1", start: 160, insert: true },
      { op: "add", type: "video", insert: true, start: 100, dur: 9, props: { asset: "v" } },
    ] as const) {
      const { tl, run, b, kept, join } = pair();
      expect(run(op).errors).toEqual([]);
      expect(kept()).toBe(false);
      tl.history.undo();
      expect(tl.store.clip(b)).toMatchObject({ transition: { type: "push", dur: 20 } });
      expect(join()).toEqual([90, 20]);
    }
  });

  it("stays at its own cut when either clip is split or copied", () => {
    const { tl, run, a, b, kept } = pair();
    const r = run(
      { op: "split", id: a, at: 50, as: "tmp_a" },
      { op: "split", id: b, at: 130, as: "tmp_b" },
      { op: "duplicate", id: b, as: "tmp_c" },
    );
    expect(kept()).toBe(true);
    for (const id of Object.values(r.ids))
      expect(tl.store.clip(id)).not.toHaveProperty("transition");
  });
});

describe("the sound of a transition", () => {
  it("runs past the cut on both sides at equal power", () => {
    const { tl } = pair(20);
    const [out, into] = segments(tl.store.cut());
    expect([out!.end, into!.start]).toEqual([110 * PER, 90 * PER]);
    for (const f of [90, 95, 100, 109]) {
      const power = out!.gain(f * PER) ** 2 + into!.gain(f * PER) ** 2;
      expect(power).toBeCloseTo(1, 6);
    }
    expect([out!.gain(50 * PER), into!.gain(150 * PER)]).toEqual([1, 1]);
  });

  it("stops where the source does", () => {
    const { tl, run, add } = project();
    add();
    const b = add({ dur: 60 });
    run({ op: "update", id: b, props: { transition: { type: "slide", dur: 20 } } });
    const [out, into] = segments(tl.store.cut());
    expect([out!.end, into!.start]).toEqual([300 * PER, 300 * PER]);
  });

  it("is left alone between two halves of one take", () => {
    const { tl, run, add } = project();
    const a = add();
    run(
      { op: "split", id: a, at: 100, as: "tmp_b" },
      { op: "update", id: "tmp_b", props: { transition: { type: "wipe", dur: 20 } } },
    );
    const heard = segments(tl.store.cut());
    expect(heard).toHaveLength(1);
    expect(heard[0]!.gain(100 * PER)).toBe(1);
  });
});
