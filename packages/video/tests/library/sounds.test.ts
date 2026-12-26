import { describe, expect, it } from "vitest";
import {
  EFFECT_GROUPS,
  find,
  isMusic,
  keysUnder,
  MUSIC_GROUPS,
  repeatTo,
  SOUNDS,
  soundAsset,
  writeSound,
} from "../../src/library";
import { mix, segments } from "../../src/media/mix";
import { Asset, type ClipOf } from "../../src/model/schema";
import type { Timeline } from "../../src/model/timeline";
import { project } from "../model/fixture";

const sound = (id: string) => SOUNDS.find((s) => s.id === id)!;
const audio = (tl: Timeline) =>
  [...tl.store.allClips()]
    .filter((c): c is ClipOf<"audio"> => c.type === "audio")
    .sort((a, b) => a.start - b.start);

describe("the sounds", () => {
  it("say what they are for and can be found", () => {
    for (const s of SOUNDS) {
      expect(s.about.length, s.id).toBeGreaterThan(15);
      expect([...MUSIC_GROUPS, ...EFFECT_GROUPS]).toContain(s.group);
      expect(Asset.safeParse(soundAsset(s)).success).toBe(true);
    }
    expect(find(SOUNDS, "bell").map((s) => s.id)).toContain("ding");
    expect(find(SOUNDS, "piano").map((s) => s.id)).toContain("morning");
    // music repeats without a gap at every frame rate only when it is whole seconds long
    expect(SOUNDS.filter(isMusic).every((s) => Number.isInteger(s.seconds))).toBe(true);
  });
  it("are added and taken away again in one step", () => {
    const { tl, run } = project();
    run(...writeSound(tl, soundAsset(sound("pop")), { start: 40 }));
    expect(audio(tl)).toMatchObject([{ start: 40, dur: 9 }]);
    tl.history.undo();
    expect(audio(tl)).toHaveLength(0);
    expect(tl.store.assets().some((a) => a.name === "Pop")).toBe(false);
  });
  it("repeat to the end of the video, softly out", () => {
    const { tl, run } = project();
    const asset = soundAsset(sound("morning"));
    run(...writeSound(tl, asset, { start: 30, until: 1800 }));
    const parts = audio(tl);
    expect(parts.map((c) => [c.start, c.dur, c.in, c.fadeOut])).toEqual([
      [30, 720, 0, 0],
      [750, 720, 0, 0],
      [1470, 330, 0, 45],
    ]);
    expect(new Set(parts.map((c) => c.trackId)).size).toBe(1);
    expect(parts[0]!.group && new Set(parts.map((c) => c.group)).size).toBe(1);
    tl.history.undo();
    expect(audio(tl)).toHaveLength(0);
  });
  it("are cut where the video is shorter", () => {
    const { tl, run } = project();
    run(...writeSound(tl, soundAsset(sound("drive")), { start: 0, until: 300 }));
    expect(audio(tl)).toMatchObject([{ start: 0, dur: 300, fadeOut: 45 }]);
  });
  it("go under one another where they would meet", () => {
    const { tl, run } = project();
    run(...writeSound(tl, soundAsset(sound("hit")), { start: 100 }));
    run(...writeSound(tl, soundAsset(sound("drive")), { start: 0, until: 300 }));
    expect(new Set(audio(tl).map((c) => c.trackId)).size).toBe(2);
  });
  it("can be repeated later on, from any part of a file", () => {
    const { tl, run } = project();
    run(...writeSound(tl, soundAsset(sound("sunny")), { start: 0 }));
    const [clip] = audio(tl);
    run({ op: "trim", id: clip!.id, edge: "start", to: 60 });
    run(...repeatTo(tl, audio(tl), 1500));
    expect(audio(tl).map((c) => [c.start, c.dur, c.in])).toEqual([
      [60, 900, 60],
      [960, 540, 0],
    ]);
    run(...repeatTo(tl, audio(tl), 1200));
    expect(audio(tl).at(-1)).toMatchObject({ start: 960, dur: 240, fadeOut: 45 });
  });
  it("are heard without a dip where they repeat", async () => {
    const { tl, run } = project();
    run(...writeSound(tl, soundAsset(sound("morning")), { start: 0, until: 1500 }));
    const list = segments(tl.store.cut());
    const at = 24 * 48_000;
    const [left] = await mix(list, at - 200, 400, async (_s, _from, n) => [
      new Float32Array(n).fill(0.5),
      new Float32Array(n).fill(0.5),
    ]);
    expect(Math.min(...left)).toBeCloseTo(0.5, 5);
  });
});

describe("music under speech", () => {
  const clip = { start: 100, dur: 900, volume: 0.8 } as ClipOf<"audio">;
  it("goes down before a word and up after the last", () => {
    const keys = keysUnder(clip, [[400, 500]], 30)!;
    expect(keys.map((k) => k.at)).toEqual([290, 300, 400, 424]);
    expect(keys.map((k) => Math.round(k.value * 100))).toEqual([80, 18, 18, 80]);
  });
  it("stays down through short pauses", () => {
    expect(
      keysUnder(
        clip,
        [
          [430, 500],
          [400, 420],
          [900, 950],
        ],
        30,
      ),
    ).toHaveLength(8);
  });
  it("is left alone when nothing is said meanwhile", () => {
    expect(keysUnder(clip, [[2000, 2100]], 30)).toBeNull();
  });
});
