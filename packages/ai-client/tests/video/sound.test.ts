import type { ClipOf } from "@arture/video";
import { expect, it } from "vitest";
import { editTimeline, pausesOf, runVideoTool } from "../../src/video";
import { outlineOf, quiet } from "../../src/video/sound";
import { edit } from "./fixture";

it("finds pauses against the voice, through hum and clicks", () => {
  const l = new Uint8Array(1000).fill(140);
  // a hum at a twentieth of the voice, and a click in the middle of it
  l.fill(9, 300, 420);
  l.fill(140, 360, 363);
  // a gap between two words
  l.fill(5, 600, 620);
  expect(quiet(l)).toEqual([[300, 420]]);
  expect(quiet(l, 0.1)).toEqual([
    [300, 420],
    [600, 620],
  ]);
  // told a level, only that counts
  expect(quiet(l, 0.5, -40)).toEqual([]);
});

it("gives pauses in seconds of the timeline, with a breath on both sides", () => {
  const { tl, host, talk } = edit();
  const clip = () => tl.store.clip(talk) as ClipOf<"video">;
  expect(pausesOf(clip(), 30, host)).toEqual([
    [3.14, 4.1],
    [9.14, 9.9],
  ]);
  // the same moments of the file, in a clip that starts later in it and plays faster
  editTimeline(tl, { label: "x", ops: [{ op: "trim", id: talk, edge: "start", to: 2 }] }, host);
  editTimeline(tl, { label: "x", ops: [{ op: "speed", id: talk, speed: 2 }] }, host);
  expect(pausesOf(clip(), 30, host)).toEqual([
    [2.57, 3.05],
    [5.57, 5.95],
  ]);
});

it("takes footage without a sound in it for a picture, not for a pause", () => {
  const { tl, host, talk } = edit();
  const mute = { ...host, sound: () => new Uint8Array(2000) };
  expect(pausesOf(tl.store.clip(talk) as ClipOf<"video">, 30, mute)).toEqual([]);
});

it("answers the tool for one clip or all, and says what it cannot do", () => {
  const { tl, host, talk, song } = edit();
  const find = (input: object, h = host) => runVideoTool(tl, "find_silences", input, h);
  expect(find({ shortest: 1.1 })).toMatchObject({
    ok: true,
    clips: [
      { id: song, pauses: [], total: 0 },
      { id: talk, pauses: [[3.14, 4.1]], total: 0.96 },
    ],
  });
  expect(find({ id: "n9" })).toEqual({ ok: false, error: "n9 is not a clip with sound" });
  expect(find({ id: song }, { ...host, sound: () => null })).toMatchObject({
    clips: [{ error: "its sound could not be read" }],
  });
});

it("tells how loud a clip is in at most forty digits", () => {
  const l = new Uint8Array(60_000).fill(130, 30_000);
  const { each, digits } = outlineOf(l, 600);
  expect(each).toBe(15);
  expect(digits).toBe("0".repeat(20) + "6".repeat(20));
});
