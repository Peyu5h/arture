import { describe, expect, it } from "vitest";
import {
  clock,
  isFree,
  NEW_TRACK,
  nearestCut,
  nearestFree,
  nextFree,
  patched,
  snap,
  timecode,
} from "../../src";
import { project } from "./fixture";

const clips = [
  { id: "a", start: 0, dur: 100 },
  { id: "b", start: 130, dur: 70 },
];

describe("places", () => {
  it("knows what is free", () => {
    expect(isFree(clips, 100, 30)).toBe(true);
    expect(isFree(clips, 100, 31)).toBe(false);
    expect(isFree(clips, 0, 100, new Set(["a"]))).toBe(true);
  });

  it("finds the next and the nearest place that fits", () => {
    expect(nextFree(clips, 10, 30)).toBe(100);
    expect(nextFree(clips, 10, 31)).toBe(200);
    expect(nextFree(clips, 500, 31)).toBe(500);
    expect(nearestFree(clips, 135, 30)).toBe(100);
    expect(nearestFree(clips, 180, 40)).toBe(200);
  });

  it("finds the nearest cut", () => {
    expect(nearestCut(clips, 95)).toBe(100);
    expect(nearestCut(clips, 120)).toBe(130);
    expect(nearestCut(clips, 3)).toBe(0);
  });
});

it("snaps the closest edge within reach", () => {
  expect(snap([98, 198], [100, 200, 150], 5)).toEqual({ by: 2, at: 100 });
  expect(snap([90, 199], [100, 200], 5)).toEqual({ by: 1, at: 200 });
  expect(snap([90], [100], 5)).toBeNull();
});

it("writes timecodes", () => {
  expect(timecode(0, 30)).toBe("00:00:00");
  expect(timecode(30 * 65 + 7, 30)).toBe("01:05:07");
  expect(timecode(30 * 3661, 30)).toBe("1:01:01:00");
  expect(clock(7.4)).toBe("0:07");
  expect(clock(3723)).toBe("1:02:03");
});

it("shows moved clips on their new track, in order, without touching the original", () => {
  const { tl, add } = project();
  const a = add({ dur: 30 });
  const b = add({ dur: 30 });
  const text = add({ type: "text", dur: 30, props: { text: "Hi" } });
  const cut = tl.store.cut();
  const next = patched(
    cut,
    new Map([
      [a, { start: 90 }],
      [text, { trackId: "video-1", start: 70 }],
    ]),
  );
  const ids = (c: typeof cut) => c.tracks.map((t) => t.clips.map((x) => x.id));
  expect(ids(next)).toEqual([[], [b, text, a], []]);
  expect(ids(cut)).toEqual([[], [a, b], [text]]);
  expect(patched(cut, new Map())).toBe(cut);
  expect(ids(patched(cut, new Map([[a, { trackId: NEW_TRACK }]]), "visual"))).toEqual([
    [],
    [b],
    [text],
    [a],
  ]);
});
