import { describe, expect, it } from "vitest";
import { type ClipOf, endOf, type Footage, type TimelineOpInput } from "../../src";
import { segments } from "../../src/media/mix";
import { asset, project } from "./fixture";

const made = (props: object = {}) => {
  const p = project();
  const id = p.add({ dur: 100, props: { asset: "v", ...props } });
  const now = () => p.tl.store.clip(id) as Footage;
  // one op, which must work and be one step to undo
  const one = (op: TimelineOpInput) => {
    const before = JSON.stringify(p.tl.store.cut());
    const r = p.run(op);
    expect(r.errors).toEqual([]);
    const after = JSON.stringify(p.tl.store.cut());
    p.tl.history.undo();
    expect(JSON.stringify(p.tl.store.cut())).toBe(before);
    p.tl.history.redo();
    expect(JSON.stringify(p.tl.store.cut())).toBe(after);
    return r.ids;
  };
  return { ...p, id, now, one };
};

describe("placing footage", () => {
  it("puts it small in a corner, or in half of the frame cropped to its shape", () => {
    const { id, now, one } = made();
    one({ op: "place", id, place: "bottom-right" });
    expect(now()).toMatchObject({ scale: 0.34, x: 590, y: 313, rotation: 0 });
    one({ op: "place", id, place: "left" });
    expect(now()).toMatchObject({ x: -480, y: 0, scale: 1 });
    expect(now().crop).toEqual({ left: 0.25, right: 0.25, top: 0, bottom: 0 });
  });

  it("takes keys of the place away and keeps the others", () => {
    const { id, now, one } = made({
      keys: { x: [{ at: 0, value: 50 }], opacity: [{ at: 0, value: 0.5 }] },
    });
    one({ op: "place", id, place: "fit" });
    expect(now().keys).toEqual({ opacity: [{ at: 0, value: 0.5, ease: "linear" }] });
    expect(now()).toMatchObject({ x: 0, scale: 1 });
  });

  it("turns by quarters and goes on fitting or filling", () => {
    const { id, now, one } = made();
    one({ op: "turn", id, degrees: 90 });
    expect(now().rotation).toBe(90);
    expect(now().scale).toBeCloseTo(1080 / 1920, 3);
    one({ op: "place", id, place: "fill" });
    expect(now().scale).toBeCloseTo(1920 / 1080, 2);
    one({ op: "turn", id, degrees: 180 });
    expect(now().rotation).toBe(-90);
    one({ op: "turn", id, degrees: 90 });
    expect(now()).toMatchObject({ rotation: 0, scale: 1 });
  });
});

describe("a freeze frame", () => {
  it("holds the picture under the playhead and pushes the rest along", () => {
    const { tl, id, one, show } = made();
    const { tmp_s } = one({ op: "freeze", id, at: 40, dur: 30, as: "tmp_s" });
    const clips = tl.store.clips("video-1") as ClipOf<"video">[];
    expect(clips.map((c) => [c.start, c.dur, c.in, c.still])).toEqual([
      [0, 40, 0, false],
      [40, 30, 40, true],
      [70, 60, 40, false],
    ]);
    expect(clips[1]!.id).toBe(tmp_s);
    // it can be any length, is never sped up and makes no sound
    one({ op: "trim", id: tmp_s!, edge: "end", to: 900, ripple: true });
    expect(show()[1]).toBe(`${tmp_s} 40+860@40`);
    expect(segments(tl.store.cut()).map((s) => [s.start / 1600, s.end / 1600])).toEqual([
      [0, 40],
      [900, 960],
    ]);
  });

  it("keeps the place it had at that moment", () => {
    const { tl, id, one } = made({
      keys: {
        x: [
          { at: 0, value: 0 },
          { at: 100, value: 100 },
        ],
      },
    });
    const { tmp_s } = one({ op: "freeze", id, at: 50, dur: 10, as: "tmp_s" });
    expect(tl.store.clip(tmp_s!)).toMatchObject({ x: 50, volume: 1 });
    expect(tl.store.clip(tmp_s!)!.keys).toBeUndefined();
  });

  it("is refused outside the clip", () => {
    const { id, run } = made();
    expect(run({ op: "freeze", id, at: 100, dur: 10 }).errors[0]!.message).toMatch(/not inside/);
  });
});

describe("detached sound", () => {
  it("sounds the same from a clip of its own", () => {
    const { tl, id, run, one } = made({ volume: 0.5, fadeIn: 10 });
    run({ op: "speed", id, speed: 2 });
    const before = segments(tl.store.cut())[0]!;
    const { tmp_a } = one({ op: "detach_sound", id, as: "tmp_a" });
    const after = segments(tl.store.cut());
    expect(after).toHaveLength(1);
    expect(tl.store.clip(tmp_a!)).toMatchObject({ type: "audio", start: 0, dur: 50, speed: 2 });
    for (const k of ["start", "end", "offset", "speed", "asset"] as const)
      expect(after[0]![k]).toBe(before[k]);
    for (const at of [0, 5000, 40000]) expect(after[0]!.gain(at)).toBe(before.gain(at));
  });
});

describe("another file in the same place", () => {
  it("fills the frame if the one before did", () => {
    const { id, now, run, one } = made();
    run({ op: "add_asset", asset: asset("tall", { w: 1080, h: 1920, seconds: 2 }) });
    run({ op: "place", id, place: "fill" });
    one({ op: "replace", id, asset: "tall" });
    expect(now()).toMatchObject({ asset: "tall", dur: 60, start: 0 });
    expect(now().scale).toBeCloseTo((1920 / 1080) ** 2, 2);
  });

  it("takes the shape of a small picture and may be of the other kind", () => {
    const { tl, id, now, run, one } = made({ volume: 0.4 });
    run({ op: "place", id, place: "top-left" });
    const { x, y } = now();
    one({ op: "replace", id, asset: "i" });
    expect(now()).toMatchObject({ type: "image", x, y, dur: 100 });
    expect("volume" in now()).toBe(false);
    expect(run({ op: "replace", id, asset: "a" }).errors).toHaveLength(1);
    expect(endOf(tl.store.clip(id)!)).toBe(100);
  });
});

it("groups are made, kept by a split and not by a copy", () => {
  const { tl, id, run, one, add } = made();
  const text = add({ type: "text", props: { text: "Hi" } });
  one({ op: "group", ids: [id, text] });
  const { group } = tl.store.clip(id)!;
  expect(group).toBeTruthy();
  expect(tl.store.clip(text)!.group).toBe(group);
  const r = run({ op: "split", id, at: 50, as: "tmp_b" }, { op: "duplicate", id, as: "tmp_c" });
  expect(tl.store.clip(r.ids.tmp_b!)!.group).toBe(group);
  expect(tl.store.clip(r.ids.tmp_c!)!.group).toBeUndefined();
  one({ op: "ungroup", ids: [id, text] });
  expect(tl.store.clip(text)!.group).toBeUndefined();
});

it("markers are named, renamed and taken away", () => {
  const { tl, one } = made();
  one({ op: "marker", at: 60, name: "Chorus" });
  one({ op: "marker", at: 20 });
  one({ op: "marker", at: 60, name: "Drop" });
  expect(tl.store.project.markers).toEqual([
    { at: 20, name: "" },
    { at: 60, name: "Drop" },
  ]);
  one({ op: "marker", at: 20, name: null });
  expect(tl.store.project.markers).toHaveLength(1);
});

describe("reverse", () => {
  const back = asset("b", { seconds: 5, backward: { of: "v", from: 1, to: 6 } });

  it("shows the same moments the other way, and back again", () => {
    const { tl, run, add } = project();
    run({ op: "add_asset", asset: back });
    // seconds 2 to 5 of the source at double speed
    const id = add({ dur: 45, props: { asset: "v", in: 60, speed: 2 } });
    expect(run({ op: "reverse", id, asset: "b" }).errors).toEqual([]);
    expect(tl.store.clip(id)).toMatchObject({ asset: "b", in: 30, dur: 45, speed: 2 });
    expect(run({ op: "reverse", id, asset: "v" }).errors).toEqual([]);
    expect(tl.store.clip(id)).toMatchObject({ asset: "v", in: 60, dur: 45, speed: 2 });
    // trimmed while it runs backwards, it is the start of the source that went
    run({ op: "reverse", id, asset: "b" }, { op: "trim", id, edge: "end", to: 30 });
    run({ op: "reverse", id, asset: "v" });
    expect(tl.store.clip(id)).toMatchObject({ asset: "v", in: 90, dur: 30 });
  });

  it("refuses a file that is not the clip's own or does not reach", () => {
    const { run, add } = project();
    run({ op: "add_asset", asset: back }, { op: "add_asset", asset: asset("w") });
    const id = add({ dur: 60, props: { asset: "v", in: 180 } });
    expect(run({ op: "reverse", id, asset: "b" }).errors).toHaveLength(1);
    expect(run({ op: "reverse", id, asset: "w" }).errors).toHaveLength(1);
  });
});
