import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  applyOps,
  Cut,
  endOf,
  sourceAt,
  sourceFrames,
  Timeline,
  type TimelineOpInput,
  touching,
} from "../../src";
import { project } from "./fixture";

describe("undo", () => {
  it("undoes a batch as one step and brings the selection back", () => {
    const { tl, run, add, show } = project();
    const id = add();
    tl.select([id]);
    run({ op: "split", id, at: 100, as: "tmp_b" }, { op: "delete", id, ripple: true });
    tl.select([]);
    tl.history.undo();
    expect(show()).toEqual([`${id} 0+300@0`]);
    expect(tl.selected).toEqual([id]);
    tl.history.redo();
    expect(show()).toEqual(["n2 0+200@100"]);
  });

  it("merges a drag into one step", () => {
    const { tl, run, add, show } = project();
    const id = add({ dur: 30 });
    tl.history.beginGroup();
    for (let i = 1; i <= 20; i++) run({ op: "move", id, start: i });
    tl.history.endGroup();
    tl.history.undo();
    expect(show()).toEqual([`${id} 0+30@0`]);
  });

  it("does not count importing media or seeding as steps", () => {
    const { tl } = project();
    applyOps(
      tl,
      { label: "Import", ops: [{ op: "add_asset", asset: { ...tl.store.asset("v")!, id: "w" } }] },
      { origin: "migration" },
    );
    expect(tl.history.canUndo).toBe(false);
    expect(tl.store.asset("w")).toBeDefined();
  });
});

describe("sync", () => {
  it("two devices that seed the same project share its tracks", () => {
    const a = new Timeline();
    const b = new Timeline();
    a.seed(1920, 1080);
    b.seed(1920, 1080);
    Y.applyUpdate(a.ydoc, Y.encodeStateAsUpdate(b.ydoc));
    expect(a.store.tracks().map((t) => t.id)).toEqual(["audio-1", "video-1"]);
  });

  it("leaves out items it cannot read", () => {
    const { tl } = project();
    tl.ydoc.getMap("nodes").set("bad", new Y.Map([["type", "clip-from-the-future"]]));
    expect(tl.store.get("bad")).toBeUndefined();
    expect(Cut.parse(tl.store.cut()).tracks).toHaveLength(2);
  });
});

// small seeded generator, so a failure can be replayed
function random(seed: number) {
  let s = seed;
  return (n: number) => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return Math.floor((s / 4294967296) * n);
  };
}

const SPEEDS = [0.25, 0.7, 1, 1.5, 2, 4];

describe("invariants under random edits", () => {
  for (let seed = 1; seed <= 40; seed++)
    it(`seed ${seed}: clips never overlap, never outrun the source, and undo returns`, () => {
      const { tl, run, add } = project();
      const r = random(seed);
      add();
      add({ type: "audio", props: { asset: "a" }, dur: 400 });
      const before = JSON.stringify(tl.store.cut());
      tl.history.manager.clear();
      for (let i = 0; i < 250; i++) {
        const clips = [...tl.store.allClips()];
        const c = clips[r(clips.length)];
        const tracks = tl.store.tracks();
        const t = tracks[r(tracks.length)]!;
        const at = r(1200);
        const ops: TimelineOpInput[] = [
          { op: "add", type: "video", start: at, props: { asset: "v", in: r(100) } },
          { op: "add", type: "text", start: at, props: { text: "x" }, insert: r(2) === 0 },
          { op: "add_track", kind: r(2) ? "visual" : "audio" },
          { op: "close_gap", trackId: t.id, at },
          { op: "delete_track", id: t.id },
        ];
        if (c) {
          const inside = c.start + r(c.dur + 1);
          ops.push(
            { op: "split", id: c.id, at: inside },
            { op: "split", id: c.id, at: inside },
            { op: "trim", id: c.id, edge: r(2) ? "start" : "end", to: at, ripple: r(2) === 0 },
            { op: "trim", id: c.id, edge: r(2) ? "start" : "end", to: inside, ripple: r(2) === 0 },
            { op: "move", id: c.id, trackId: t.id, start: at, insert: r(2) === 0 },
            { op: "move", id: c.id, start: tl.store.clips(c.trackId)[0]!.start, insert: true },
            { op: "speed", id: c.id, speed: SPEEDS[r(SPEEDS.length)]!, ripple: r(2) === 0 },
            {
              op: "update",
              id: c.id,
              props: { fadeIn: r(40), keys: { volume: [{ at: r(90), value: 0.5 }] } },
            },
            { op: "update", id: c.id, props: { transition: { type: "push", dur: 1 + r(60) } } },
            { op: "duplicate", id: c.id },
            { op: "delete", id: c.id, ripple: r(2) === 0 },
          );
        }
        run(ops[r(ops.length)]!);
        for (const track of tl.store.tracks()) {
          let from = 0;
          for (const [i, clip] of tl.store.clips(track.id).entries()) {
            // a transition never outlives the clip it starts from
            if ("transition" in clip && clip.transition)
              expect(touching(tl.store.clips(track.id), i)).not.toBeNull();
            expect(clip.start).toBeGreaterThanOrEqual(from);
            from = endOf(clip);
            if ("in" in clip) {
              expect(clip.in).toBeGreaterThanOrEqual(0);
              expect(sourceAt(clip, endOf(clip))).toBeLessThanOrEqual(
                sourceFrames(tl.store.asset(clip.asset)!, 30) + 1e-3,
              );
            }
          }
        }
      }
      while (tl.history.canUndo) tl.history.undo();
      expect(JSON.stringify(tl.store.cut())).toBe(before);
    });
});
