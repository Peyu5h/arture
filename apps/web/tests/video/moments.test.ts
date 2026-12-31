import { type Asset, applyOps, Timeline, type TimelineOpInput } from "@arture/video";
import { expect, it } from "vitest";
import { moments, momentsAfter } from "@/video/ask/moments";

const file: Asset = {
  id: "f",
  type: "asset",
  kind: "video",
  name: "shot.mp4",
  mime: "video/mp4",
  bytes: 1,
  seconds: 60,
  w: 1920,
  h: 1080,
  sound: false,
  addedAt: 0,
};
function edit(...ops: TimelineOpInput[]) {
  const tl = new Timeline();
  tl.seed(1920, 1080);
  const run = (...more: TimelineOpInput[]) => {
    const r = applyOps(tl, { label: "x", ops: more }, { origin: "local" });
    expect(r.errors).toEqual([]);
    return r.ids;
  };
  run({ op: "add_asset", asset: file });
  if (ops.length) run(...ops);
  return { tl, run, had: () => new Set([...tl.store.allClips()].map((c) => c.id)) };
}
const shot = (start: number, dur: number): TimelineOpInput => ({
  op: "add",
  type: "video",
  start,
  dur,
  props: { asset: "f" },
});

it("shows every shot once, and spreads out when there are few", () => {
  expect(moments(edit(shot(0, 90), shot(90, 30)).tl)).toEqual([10, 30, 45, 70, 90, 105]);
  const many = edit(...Array.from({ length: 40 }, (_, i) => shot(i * 30, 30)));
  const at = moments(many.tl);
  expect(at).toHaveLength(12);
  expect([at[0], at.at(-1)]).toEqual([15, 36 * 30 + 15]);
});

it("brings back frames of what changed how it looks, and none for cuts and fades", () => {
  const { tl, run, had } = edit(shot(0, 300));
  const [id = ""] = had();
  const before = had();
  const title: TimelineOpInput = {
    op: "add",
    type: "text",
    start: 0,
    dur: 90,
    props: { text: "Day one", enter: { type: "rise", dur: 15 } },
  };
  run(title);
  // after its entrance, in the middle and near its end
  const seen = momentsAfter(tl, { ops: [title] }, before);
  expect(seen).toHaveLength(3);
  expect(seen[0]).toBeGreaterThan(15);
  expect(seen[2]).toBeLessThan(90);

  const none = (op: object) => expect(momentsAfter(tl, { ops: [op] }, had())).toEqual([]);
  none({ op: "cut", ranges: [[1, 2]] });
  none({ op: "update", id, props: { fadeOut: 2, volume: 0.2 } });
  expect(momentsAfter(tl, { ops: [{ op: "update", id, props: { scale: 2 } }] }, had())).toEqual([
    60, 150, 240,
  ]);
  const dress = { op: "dress", ids: [id], effects: ["vhs"] };
  expect(momentsAfter(tl, { ops: [dress] }, had())).toEqual([60, 150, 240]);
  expect(momentsAfter(tl, { ops: [{ op: "dress", mask: "box" }] }, had()).length).toBeGreaterThan(
    0,
  );
  none({ op: "dress", ids: [id], curve: "hero" });
  expect(momentsAfter(tl, { ops: [{ op: "resize", w: 1080, h: 1920 }] }, had())).toEqual(
    moments(tl),
  );
});

it("judges a look of all captions by the first few, and one line by itself", () => {
  const lines = [0, 30, 60, 90, 120].map((start) => ({ start, dur: 20, text: "some words" }));
  const { tl, had } = edit({ op: "add_captions", lines });
  const ids = [...had()];
  expect(momentsAfter(tl, { ops: [{ op: "caption_style", props: {} }] }, had())).toEqual([
    10, 40, 70,
  ]);
  const one = momentsAfter(tl, { ops: [{ op: "edit_caption", id: ids[4], text: "x" }] }, had());
  expect(one.every((f) => f >= 120 && f < 140)).toBe(true);
});
