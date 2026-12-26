import { describe, expect, it } from "vitest";
import { fillSlots, slotsOf, TEMPLATES, templateCut, writeTemplate } from "../../src/library";
import type { Asset } from "../../src/model/schema";
import { project } from "../model/fixture";

const reel = TEMPLATES.find((t) => t.slug === "weekend-reel")!;
const own = (id: string, more: Partial<Asset> = {}): Asset => ({
  ...{ id, type: "asset", kind: "image", name: `${id}.jpg`, mime: "image/jpeg", bytes: 1 },
  ...{ seconds: 0, w: 1600, h: 900, sound: false, addedAt: 0, ...more },
});

describe.each(TEMPLATES)("$title", (t) => {
  it("goes in without a clash", () => {
    const { tl, run } = project();
    expect(run(...writeTemplate(tl, t)).errors).toEqual([]);
  });

  it("is a whole video of its size and length", () => {
    const cut = templateCut(t);
    expect(cut.project).toMatchObject({ w: t.w, h: t.h, fps: 30 });
    const clips = cut.tracks.flatMap((x) => x.clips);
    const ends = clips.map((c) => c.start + c.dur);
    expect(Math.max(...ends)).toBe(t.seconds * 30);
    expect(t.poster).toBeLessThan(t.seconds);
    const pictures = clips.filter((c) => c.type === "image");
    expect(pictures.every((c) => c.type === "image" && c.slot)).toBe(true);
    expect(clips.some((c) => c.type === "audio")).toBe(true);
  });
});

it("goes in and comes out in one step, after what is there", () => {
  const { tl, run, add } = project();
  add({ dur: 60 });
  const before = [...tl.store.allClips()].length;
  expect(run(...writeTemplate(tl, reel)).errors).toEqual([]);
  // the project keeps its own shape
  expect(tl.store.project).toMatchObject({ w: 1920, h: 1080 });
  expect(slotsOf(tl)[0]?.start).toBe(60);
  tl.history.undo();
  expect([...tl.store.allClips()]).toHaveLength(before);
});

it("puts own pictures and videos in the places of the samples", () => {
  const { tl, run } = project();
  run(...writeTemplate(tl, reel));
  const slots = slotsOf(tl);
  const film = own("film", { kind: "video", mime: "video/mp4", seconds: 1, w: 1080, h: 1920 });
  const mine = [own("photo"), film];
  const pairs = mine.map((a, i) => [slots[i]!, a] as const);
  const r = run(
    ...mine.map((asset) => ({ op: "add_asset", asset }) as const),
    ...fillSlots(tl, pairs),
  );
  expect(r.errors).toEqual([]);
  const main = tl.store.clips(tl.store.tracks("visual")[0]!.id);
  expect(main[0]).toMatchObject({ type: "image", asset: "photo", start: 0, dur: slots[0]!.dur });
  // a second of video is slowed down to last as long as the sample did
  expect(main[1]).toMatchObject({ type: "video", asset: "film", dur: slots[1]!.dur, volume: 0 });
  expect(main[1]).toMatchObject({ transition: slots[1]!.transition });
  expect(slotsOf(tl)).toHaveLength(slots.length - 2);
  // the slow move closer goes on, from the size that fills an upright frame
  for (const c of main.slice(0, 2)) {
    if (c.type !== "image" && c.type !== "video") continue;
    const { w, h } = tl.store.project;
    const a = tl.store.asset(c.asset)!;
    const fits =
      Math.min(w / a.w, h / a.h) * Math.min(c.scale, ...(c.keys?.scale ?? []).map((k) => k.value));
    expect(a.w * fits).toBeGreaterThanOrEqual(w - 1);
    expect(a.h * fits).toBeGreaterThanOrEqual(h - 1);
  }
  // a sample nothing shows any more is not kept
  expect(tl.store.asset(slots[0]!.asset)).toBeUndefined();
});

it("is no sample once it has been replaced by hand", () => {
  const { tl, run } = project();
  run(...writeTemplate(tl, reel));
  const [first] = slotsOf(tl);
  run({ op: "add_asset", asset: own("photo") }, { op: "replace", id: first!.id, asset: "photo" });
  expect(slotsOf(tl).some((c) => c.id === first!.id)).toBe(false);
});
