import type { ClipOf } from "@arture/video";
import { RAMPS, slotsOf, TEMPLATES, TITLES, textsOf } from "@arture/video/library";
import { describe, expect, it } from "vitest";
import { editTimeline } from "../../src/video";
import { edit } from "./fixture";

const batch = (...ops: object[]) => ({ label: "Edit", ops });
const texts = (tl: ReturnType<typeof edit>["tl"]) =>
  [...tl.store.allClips()].filter((c): c is ClipOf<"text"> => c.type === "text");

describe("a ready title", () => {
  it.each(TITLES.map((t) => [t.id, textsOf(t)] as const))(
    "%s goes in with its words",
    (style, own) => {
      const { tl, host } = edit();
      const words = own.map((_, i) => `Word ${i}`);
      const r = editTimeline(
        tl,
        batch({ op: "title", style, texts: words, start: 2, dur: 5 }),
        host,
      );
      expect(r).toMatchObject({ ok: true });
      const said = texts(tl);
      expect(new Set(said.map((c) => c.text))).toEqual(new Set(words));
      expect(Math.min(...said.map((c) => c.start))).toBeGreaterThanOrEqual(60);
      expect(Math.max(...said.map((c) => c.start + c.dur))).toBeLessThanOrEqual(210);
      tl.history.undo();
      expect(texts(tl)).toEqual([]);
    },
  );

  it("marks the words between stars", () => {
    const { tl, host } = edit();
    const title = { op: "title", style: "marked", texts: ["Only *two days* left"], start: 0 };
    editTimeline(tl, batch(title), host);
    expect(texts(tl)[0]).toMatchObject({ text: "Only two days left", mark: { on: "two days" } });
  });

  it("says how many texts it takes, and changes nothing", () => {
    const { tl, host } = edit();
    const r = editTimeline(
      tl,
      batch({ op: "title", style: "name-bar", texts: ["Ana"], start: 0 }),
      host,
    );
    expect(JSON.stringify(r)).toContain("takes 2 texts");
    const odd = editTimeline(
      tl,
      batch({ op: "title", style: "neon", texts: ["A"], start: 0 }),
      host,
    );
    expect(JSON.stringify(odd)).toContain('there is no \\"neon\\"');
    expect(texts(tl)).toEqual([]);
  });
});

it("music plays to the end of the picture, an effect once", () => {
  const { tl, host } = edit();
  const r = editTimeline(
    tl,
    batch(
      { op: "sound", name: "morning", start: 5, volume: 0.2 },
      { op: "sound", name: "ding", start: 1 },
    ),
    host,
  );
  expect(r).toMatchObject({ ok: true, long: 20 });
  const heard = [...tl.store.allClips()].filter(
    (c) => c.type === "audio" && c.asset !== "hash-song",
  );
  expect(heard.map((c) => [c.start, c.dur, "volume" in c && c.volume])).toEqual(
    expect.arrayContaining([
      [150, 450, 0.2],
      [30, 48, 0.8],
    ]),
  );
});

describe("a whole video", () => {
  it("is made of the files somebody has, instead of what was there", () => {
    const { tl, host, talk, song } = edit();
    const r = editTimeline(
      tl,
      batch(
        { op: "delete", id: talk },
        { op: "delete", id: song },
        { op: "template", name: "weekend-reel", files: ["photo.mp4", "talk.mp4"] },
      ),
      host,
    );
    expect(r).toMatchObject({ ok: true, long: 15 });
    expect(tl.store.project).toMatchObject({ w: 1080, h: 1920 });
    const main = tl.store.clips(tl.store.tracks("visual")[0]!.id);
    expect(main.slice(0, 2)).toMatchObject([
      { type: "image", asset: "hash-photo" },
      { type: "video", asset: "hash-talk", volume: 0 },
    ]);
    expect(slotsOf(tl)).toHaveLength(3);
    // the places that are left are named, so they can be asked for
    expect(JSON.stringify(r)).toContain("Something to eat");
    tl.history.undo();
    expect(tl.store.clip(talk)).toBeTruthy();
  });

  it("refuses files it does not have or cannot place", () => {
    const { tl, host } = edit();
    const make = (...files: string[]) =>
      JSON.stringify(editTimeline(tl, batch({ op: "template", name: "quote", files }), host));
    expect(make("holiday.mp4")).toContain("no file");
    expect(make("song.mp4")).toContain("videos and pictures");
    expect(make("photo.mp4", "talk.mp4")).toContain("places for 1");
  });

  it.each(TEMPLATES.map((t) => t.slug))("%s has nothing wrong with it", (name) => {
    const { tl, host, talk, song } = edit();
    const gone = [talk, song].map((id) => ({ op: "delete", id }));
    const r = editTimeline(tl, batch(...gone, { op: "template", name }), host);
    expect(r).toMatchObject({ ok: true, issues: [] });
  });
});

describe("dressing shots", () => {
  const shots = (tl: ReturnType<typeof edit>["tl"]) => tl.store.clips("video-1");

  it("puts effects, a mask and a speed curve on one shot, as one step", () => {
    const { tl, host, talk } = edit();
    const dress = { op: "dress", ids: [talk], effects: ["vhs", "grain"], amount: 40 };
    const r = editTimeline(tl, batch({ ...dress, mask: "ellipse", curve: "hero" }), host);
    expect(r).toMatchObject({ ok: true, changed: [talk], long: 20 });
    expect(tl.store.clip(talk)).toMatchObject({
      effects: [
        { type: "vhs", amount: 40 },
        { type: "grain", amount: 40 },
      ],
      mask: { shape: "ellipse", w: 0.7 * (9 / 16), h: 0.7 },
      ramp: RAMPS.find((x) => x.name === "Hero")!.points,
    });
    expect(r.ok && r.timeline).toContain('"curve":"hero"');
    tl.history.undo();
    expect(tl.store.clip(talk)).not.toHaveProperty("mask");
    expect(tl.history.canUndo).toBe(false);
  });

  it("takes every shot when none is named, and clips made in the same batch", () => {
    const { tl, host, talk } = edit();
    const photo = { op: "add", as: "tmp_p", type: "image", asset: "photo.mp4", start: 20, dur: 3 };
    editTimeline(tl, batch(photo, { op: "dress", ids: ["tmp_p"], mask: "heart" }), host);
    expect(shots(tl).map((c) => "mask" in c)).toEqual([false, true]);
    // a still picture has no speed to change, which is no reason to leave the others as they are
    const all = editTimeline(tl, batch({ op: "dress", effects: ["snow"], curve: "montage" }), host);
    expect(all).toMatchObject({ ok: true });
    for (const c of shots(tl)) expect(c).toMatchObject({ effects: [{ type: "snow", amount: 50 }] });
    // the shot got shorter, and the next one follows it
    expect(shots(tl)[1]!.start).toBe(tl.store.clip(talk)!.dur);
    editTimeline(tl, batch({ op: "dress", effects: [], mask: "none", curve: "none" }), host);
    for (const c of shots(tl))
      for (const gone of ["effects", "mask", "ramp"]) expect(c).not.toHaveProperty(gone);
    expect(tl.store.clip(talk)!.dur).toBeLessThan(600);
  });

  it.each([
    [{ effects: ["sparkles"] }, 'there is no "sparkles"'],
    [{ ids: ["n999"], mask: "box" }, "n999 is not a video or an image"],
  ])("says what is wrong with %o", (props, said) => {
    const { tl, host } = edit();
    const r = editTimeline(tl, batch({ op: "dress", ...props }), host);
    expect(JSON.stringify(r).replaceAll('\\"', '"')).toContain(said);
  });
});
