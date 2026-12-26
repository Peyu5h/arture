import type { ClipOf } from "@arture/video";
import { describe, expect, it } from "vitest";
import { check, editTimeline } from "../../src/video";
import { edit } from "./fixture";

const batch = (...ops: object[]) => ({ label: "Edit", ops });

it("knows a clip by an id with one letter wrong, not by one with two", () => {
  const { tl, host } = edit();
  let n = 0;
  tl.newId = () => `letters${String(++n).padStart(5, "0")}`;
  const title = { op: "add", type: "text", start: 2, dur: 4, text: "Hello there" };
  const r = editTimeline(tl, batch(title), host);
  const id = r.ok ? r.changed[0]! : "";
  const slip = (n: number) => `${"~".repeat(n)}${id.slice(n)}`;
  const gone = (n: number) => editTimeline(tl, batch({ op: "delete", id: slip(n) }), host);
  expect(gone(2)).toMatchObject({ ok: false });
  expect(gone(1)).toMatchObject({ ok: true });
  expect(tl.store.clip(id)).toBeUndefined();
});

describe("the whole edit at once", () => {
  it("cuts pauses out of the footage and ends the music with the picture", () => {
    const { tl, host, show } = edit();
    const title = { op: "add", type: "text", start: 2, dur: 4, text: "Hello there" };
    expect(editTimeline(tl, batch(title), host)).toMatchObject({ ok: true });
    const ranges = [
      [9.14, 9.9],
      [3.14, 4.1],
    ];
    const r = editTimeline(tl, batch({ op: "cut", ranges }), host);
    expect(r).toMatchObject({
      ok: true,
      issues: [],
    });
    // three pieces that touch, each going on where the pause ended
    const [a, b, c] = tl.store.clips("video-1") as ClipOf<"video">[];
    expect([a!.dur, b!.start, b!.in, c!.start, c!.in]).toEqual([94, 94, 123, 94 + 151, 297]);
    expect(tl.store.end).toBe(600 - 29 - 23);
    expect(tl.store.clips("audio-1").map((x) => [x.start, x.dur])).toEqual([[0, 548]]);
    // the words are not cut in two: they last as long as the picture they were on
    const words = [...tl.store.allClips()].filter((x) => x.type === "text");
    expect(words.map((x) => [x.start, x.dur])).toEqual([[60, 120 - 29]]);
    expect(show()).toHaveLength(3);
  });

  it("is one undo step, whatever is in it", () => {
    const { tl, host } = edit();
    const was = JSON.stringify(tl.store.cut());
    editTimeline(
      tl,
      batch(
        { op: "cut", ranges: [[3, 4]] },
        { op: "resize", w: 1080, h: 1920 },
        { op: "pace", by: 1.2 },
      ),
      host,
    );
    expect(JSON.stringify(tl.store.cut())).not.toBe(was);
    tl.history.undo();
    expect(JSON.stringify(tl.store.cut())).toBe(was);
    expect(tl.history.canUndo).toBe(false);
  });

  it("cuts a voice on its own track only when told to", () => {
    const { tl, host, show } = edit();
    editTimeline(tl, batch({ op: "cut", ranges: [[5, 6]], sound: ["audio-1"] }), host);
    expect(show("audio-1")).toEqual(["0-5", "5-19"]);
  });

  it("plays faster without gaps, and what lies on top keeps up", () => {
    const { tl, host, talk, show } = edit();
    editTimeline(
      tl,
      batch({ op: "split", id: talk, at: 7.1 }, { op: "split", id: talk, at: 3.3 }),
      host,
    );
    editTimeline(tl, batch({ op: "add", type: "text", start: 15, dur: 3, text: "The end" }), host);
    for (const by of [1.3, 1 / 1.3]) {
      expect(editTimeline(tl, batch({ op: "pace", by }), host)).toMatchObject({ ok: true });
      const clips = tl.store.clips("video-1");
      for (const [i, c] of clips.slice(1).entries())
        expect(c.start).toBe(clips[i]!.start + clips[i]!.dur);
    }
    expect(show()).toHaveLength(3);
    const words = [...tl.store.allClips()].find((c) => c.type === "text")!;
    expect(Math.abs(words.start - 450)).toBeLessThan(3);
  });

  it("refits pictures and words to an upright frame", () => {
    const { tl, host, talk } = edit();
    editTimeline(
      tl,
      batch({
        op: "add",
        type: "text",
        dur: 3,
        as: "tmp_t",
        size: 200,
        w: 1600,
        y: -300,
        text: "A long title for the wide frame",
      }),
      host,
    );
    const r = editTimeline(tl, batch({ op: "resize", w: 1080, h: 1920 }), host);
    expect(r).toMatchObject({ ok: true, issues: [] });
    expect(tl.store.clip(talk)).toMatchObject({ scale: 3.16, x: 0, y: 0 });
    const words = [...tl.store.allClips()].find((c) => c.type === "text")!;
    expect(words).toMatchObject({ w: 929, y: -533.333 });
    // and back: what filled the frame fills it again
    editTimeline(tl, batch({ op: "resize", w: 1920, h: 1080 }), host);
    expect(tl.store.clip(talk)).toMatchObject({ scale: 1 });
  });
});

describe("a batch as models write them", () => {
  it("ends music where the picture ends by then", () => {
    const { tl, host, talk, song } = edit();
    const ops = [
      { op: "trim", id: talk, edge: "end", to: 12 },
      { op: "cut", ranges: [[0, 2]] },
      { op: "trim", id: song, edge: "end", to: "picture" },
    ];
    expect(editTimeline(tl, batch(...ops), host)).toMatchObject({ ok: true, long: 10, issues: [] });
  });

  it("takes loose props, files by name and scale by word", () => {
    const { tl, host, talk } = edit();
    const r = editTimeline(
      tl,
      batch(
        { op: "trim", id: talk, edge: "end", to: 10 },
        {
          op: "add",
          as: "tmp_p",
          type: "image",
          start: 10,
          dur: 3,
          asset: "photo.mp4",
          scale: "fill",
        },
        { op: "update", id: "tmp_p", props: { transition: { type: "crossfade", dur: 0.5 } } },
      ),
      host,
    );
    expect(r).toMatchObject({ ok: true, long: 20 });
    const [, photo] = tl.store.clips("video-1");
    expect(photo).toMatchObject({ start: 300, dur: 90, scale: 2.37, transition: { dur: 15 } });
  });

  it("changes nothing when one op is wrong, and says which in seconds", () => {
    const { tl, host, talk } = edit();
    const was = JSON.stringify(tl.store.cut());
    const wrong = (...ops: object[]) => {
      const r = editTimeline(tl, batch(...ops), host);
      expect(JSON.stringify(tl.store.cut())).toBe(was);
      expect(tl.history.canRedo).toBe(false);
      return "errors" in r ? r.errors?.map((e) => `${e.op}: ${e.error}`) : [r];
    };
    const video = { op: "add", type: "video", trackId: "video-1", start: 4, dur: 2 };
    expect(wrong({ op: "split", id: talk, at: 5 }, { ...video, asset: "talk.mp4" })).toEqual([
      `2: 4 s to 6 s overlap clip ${talk} on track video-1`,
    ]);
    expect(wrong({ op: "split", id: talk, at: 25 })).toEqual([
      `1: 25 s is not inside ${talk} (0 s to 20 s)`,
    ]);
    expect(wrong({ op: "trim", id: "gone", edge: "end", to: 3 })).toEqual([
      "1: clip gone does not exist",
    ]);
    expect(wrong({ ...video, asset: "nope.mp4" })?.[0]).toMatch(
      /no file "nope.mp4"; the files are/,
    );
    expect(wrong({ op: "explode", id: talk })).toEqual(['1: there is no op "explode"']);
    expect(wrong({ op: "trim", id: talk, edge: "middle", to: 3 })?.[0]).toMatch(/^1: edge/);
    expect(wrong({ op: "update", id: talk, props: { glow: 1 } })?.[0]).toMatch(/unknown prop glow/);
    expect(wrong({ op: "speed", id: talk, speed: 9 })?.[0]).toMatch(/^1: speed/);
    expect(wrong({ op: "pace", by: 9 })?.[0]).toMatch(/^1: by/);
    expect(wrong({ op: "close_gap", trackId: "video-1", at: 2 })?.[0]).toBe(
      "1: there is a clip at 2 s, not a gap",
    );
    expect(
      wrong({ op: "add", type: "video", asset: "talk.mp4", in: 10, dur: 15, start: 30 })?.[0],
    ).toBe("1: the source has 20 s; in plus dur asks for 25 s");
  });
});

describe("what an editor would send back", () => {
  const issues = (...ops: object[]) => {
    const { tl, host, talk, song } = edit();
    const r = editTimeline(
      tl,
      batch(
        ...ops.map((o) => ({
          ...o,
          ...("id" in o && { id: o.id === "talk" ? talk : o.id === "song" ? song : o.id }),
        })),
      ),
      host,
    );
    return ("issues" in r && r.issues) || [JSON.stringify(r)];
  };
  const words = (over: object) => ({ op: "add", type: "text", dur: 3, text: "Hello", ...over });

  it("words off the frame, over each other or gone too soon", () => {
    expect(issues(words({ x: 900 }))[0]).toMatch(/runs \d+ px off the frame/);
    expect(issues(words({}), words({ y: 30 }))[0]).toMatch(/lie over each other from 0 s/);
    expect(issues(words({}), words({ y: 200 }))).toEqual([]);
    expect(issues(words({ dur: 1, text: "Quite a few words to take in at a glance" }))[0]).toMatch(
      /too short to read; it needs about 3\.0 s/,
    );
  });
  it("black, dead stops, long transitions and flickers", () => {
    expect(issues({ op: "trim", id: "talk", edge: "start", to: 2 })[0]).toBe(
      "nothing on screen from 0 to 2 s; close the gap",
    );
    expect(issues({ op: "trim", id: "talk", edge: "end", to: 12 })[0]).toMatch(
      /picture ends at 12 s but the sound goes on to 20 s over black; trim n2 "song.mp4" to 12/,
    );
    expect(issues({ op: "update", id: "song", props: { fadeOut: 0 } })[0]).toMatch(
      /stops dead at 20 s/,
    );
    expect(issues({ op: "update", id: "song", props: { fadeOut: 2 } })).toEqual([]);
    expect(
      issues(
        { op: "split", id: "talk", at: 1, as: "tmp_b" },
        { op: "update", id: "tmp_b", props: { transition: { type: "wipe", dur: 2 } } },
      )[0],
    ).toMatch(/at most 1 s, better half/);
    expect(issues({ op: "split", id: "talk", at: 0.1 })[0]).toMatch(
      /lasts only 0\.1 s and flickers/,
    );
  });
  it("leaves alone what was so before the request", () => {
    const { tl, host, song } = edit();
    editTimeline(tl, batch({ op: "update", id: song, props: { fadeOut: 0 } }), host);
    const known = new Set(check(tl, host).map((i) => i.key));
    expect([...known]).toEqual([`end ${song}`]);
    expect(editTimeline(tl, batch(words({})), host, known)).toMatchObject({ issues: [] });
  });
});
