import { beatsIn, type ClipOf, endOf } from "@arture/video";
import { expect, it } from "vitest";
import { editTimeline, type Host } from "../../src/video";
import { edit } from "./fixture";

const batch = (...ops: object[]) => ({ label: "Edit", ops });
// a hit every half second, so every 15 frames
const drums: Host["sound"] = (_, from, to) =>
  new Uint8Array(Math.round((to - from) * 100)).map((_, i) => 30 + 200 * 0.8 ** (i % 50));

function shots() {
  const made = edit();
  const cut = (at: number) => {
    const last = made.tl.store.clips("video-1").at(-1)!;
    made.run({ op: "split", id: last.id, at });
  };
  for (const at of [67, 128, 200]) cut(at);
  made.run({ op: "trim", id: made.tl.store.clips("video-1").at(-1)!.id, edge: "end", to: 280 });
  return { ...made, host: { ...made.host, sound: drums } };
}

it("moves every cut to the nearest beat, and leaves the music", () => {
  const { tl, host, run } = shots();
  run({ op: "add", type: "text", start: 130, dur: 30, props: { text: "Here" } });
  const song = tl.store.clips("audio-1")[0]!;
  expect(editTimeline(tl, batch({ op: "on_beat" }), host)).toMatchObject({ ok: true });
  const all = tl.store.clips("video-1");
  for (const c of all) expect(Math.abs(endOf(c) - Math.round(endOf(c) / 15) * 15)).toBeLessThan(2);
  for (const [i, c] of all.slice(1).entries()) expect(c.start).toBe(endOf(all[i]!));
  expect(tl.store.clips("audio-1")[0]).toEqual(song);
  // the words stay on the third shot
  const words = [...tl.store.allClips()].find((c) => c.type === "text")!;
  expect(words.start - all[2]!.start).toBeLessThan(4);
  expect(words.start).toBeGreaterThanOrEqual(all[2]!.start);
});

it("cuts less often when asked for every fourth beat", () => {
  const { tl, host } = shots();
  editTimeline(tl, batch({ op: "on_beat", every: 4 }), host);
  const ends = tl.store.clips("video-1").map(endOf);
  for (const [i, e] of ends.entries()) expect(e - (ends[i - 1] ?? 0)).toBeGreaterThan(55);
});

it("says so when nothing beats", () => {
  const { tl, host } = edit();
  const r = editTimeline(tl, batch({ op: "on_beat" }), { ...host, sound: () => null });
  expect(r).toMatchObject({ ok: false });
  expect(JSON.stringify(r)).toContain("no beat was found");
});

it("knows where the beats of a trimmed and faster clip are", () => {
  const { tl, song } = edit();
  const c = tl.store.clip(song) as ClipOf<"audio">;
  const beats = [0, 15, 30, 45, 60];
  expect(beatsIn({ ...c, in: 15, start: 100, speed: 1.5, dur: 21, beats })).toEqual([
    100, 110, 120,
  ]);
});
