import { describe, expect, it } from "vitest";
import { project } from "./fixture";

describe("add", () => {
  it("puts videos one after another on the back track at their own length", () => {
    const { add, show } = project();
    add();
    add();
    expect(show()).toEqual(["n1 0+300@0", "n2 300+300@0"]);
  });

  it("puts words on a layer above the video and reuses it when there is room", () => {
    const { tl, add, show } = project();
    add();
    add({ type: "text", start: 0, dur: 60, props: { text: "One" } });
    add({ type: "text", start: 90, dur: 60, props: { text: "Two" } });
    const tracks = tl.store.tracks("visual");
    expect(tracks).toHaveLength(2);
    expect(show(tracks[1]!.id)).toEqual(["n3 0+60", "n4 90+60"]);
  });

  it("gives overlapping sound its own track", () => {
    const { tl, add } = project();
    add({ type: "audio", props: { asset: "a" } });
    add({ type: "audio", props: { asset: "a" }, start: 30, dur: 30 });
    expect(tl.store.tracks("audio")).toHaveLength(2);
  });

  it("inserts at a cut and pushes the rest", () => {
    const { add, show } = project();
    add();
    add({ insert: true, start: 0, dur: 30 });
    expect(show()).toEqual(["n2 0+30@0", "n1 30+300@0"]);
  });

  it("explains what is wrong", () => {
    const { run, add } = project();
    add();
    const r = run(
      { op: "add", type: "video", props: { asset: "nope" } },
      { op: "add", type: "video", trackId: "video-1", start: 10, props: { asset: "v" } },
      { op: "add", type: "audio", trackId: "video-1", props: { asset: "a" } },
      { op: "add", type: "video", start: 600, dur: 400, props: { asset: "v" } },
      { op: "add", type: "text", props: { text: "Hi", colour: "#ffffff" } },
      { op: "add", type: "text", props: { text: "Hi", color: "red" } },
    );
    expect(r.applied).toBe(0);
    expect(r.errors.map((e) => e.message)).toEqual([
      "video clips need props.asset, the id of a video in the project",
      "frames 10 to 310 overlap clip n1 on track video-1",
      "audio clips cannot go on the visual track video-1",
      "the source has 300 frames; in plus dur asks for 400",
      "unknown prop colour for a text clip",
      expect.stringContaining("invalid text clip: color"),
    ]);
  });
});

describe("split", () => {
  it("keeps both halves in step with the source", () => {
    const { run, add, show } = project();
    const id = add();
    const r = run({ op: "split", id, at: 100, as: "tmp_r" });
    expect(show()).toEqual([`${id} 0+100@0`, `${r.ids.tmp_r} 100+200@100`]);
  });

  it("refuses the edges, where one half would be empty", () => {
    const { run, add } = project();
    const id = add();
    expect(run({ op: "split", id, at: 0 }).errors[0]!.message).toContain("not inside");
    expect(run({ op: "split", id, at: 300 }).errors).toHaveLength(1);
  });

  it("splits what an earlier split in the batch made", () => {
    const { run, add, show } = project();
    const id = add();
    run(
      { op: "split", id, at: 100, as: "tmp_b" },
      { op: "split", id: "tmp_b", at: 200, as: "tmp_c" },
      { op: "delete", id: "tmp_b", ripple: true },
    );
    expect(show()).toEqual([`${id} 0+100@0`, "n3 100+100@200"]);
  });
});

describe("trim", () => {
  it("stops at the source and never empties the clip", () => {
    const { run, add, show } = project();
    const id = add({ start: 50 });
    run({ op: "trim", id, edge: "start", to: 80 });
    expect(show()).toEqual([`${id} 80+270@30`]);
    run({ op: "trim", id, edge: "start", to: 0 });
    expect(show()).toEqual([`${id} 50+300@0`]);
    run({ op: "trim", id, edge: "end", to: 9999 });
    expect(show()).toEqual([`${id} 50+300@0`]);
    run({ op: "trim", id, edge: "end", to: 0 });
    expect(show()).toEqual([`${id} 50+1@0`]);
  });

  it("stops at neighbours", () => {
    const { run, add, show } = project();
    const a = add({ dur: 100 });
    const b = add({ start: 200, dur: 50, props: { asset: "v", in: 100 } });
    run({ op: "trim", id: a, edge: "end", to: 260 }, { op: "trim", id: b, edge: "start", to: 10 });
    expect(show()).toEqual([`${a} 0+200@0`, `${b} 200+50@100`]);
  });

  it("ripples later clips along with either edge", () => {
    const { run, add, show } = project();
    const a = add();
    const b = add({ start: 330, dur: 60 });
    run({ op: "trim", id: a, edge: "end", to: 200, ripple: true });
    expect(show()).toEqual([`${a} 0+200@0`, `${b} 230+60@0`]);
    run({ op: "trim", id: a, edge: "start", to: 50, ripple: true });
    expect(show()).toEqual([`${a} 0+150@50`, `${b} 180+60@0`]);
  });

  it("lets a rippled first clip have its beginning back", () => {
    const { run, add, show } = project();
    const a = add();
    const b = add({ dur: 60 });
    run({ op: "trim", id: a, edge: "start", to: 50, ripple: true });
    expect(show()).toEqual([`${a} 0+250@50`, `${b} 250+60@0`]);
    run({ op: "trim", id: a, edge: "start", to: -20, ripple: true });
    expect(show()).toEqual([`${a} 0+270@30`, `${b} 270+60@0`]);
    run({ op: "trim", id: a, edge: "start", to: -999, ripple: true });
    expect(show()).toEqual([`${a} 0+300@0`, `${b} 300+60@0`]);
  });

  it("lets a picture grow to any length", () => {
    const { run, add, show } = project();
    const id = add({ type: "image", props: { asset: "i" } });
    run({ op: "trim", id, edge: "end", to: 5000 });
    expect(show()).toEqual([`${id} 0+5000`]);
  });
});

describe("move", () => {
  it("reorders on one track without leaving a hole", () => {
    const { run, add, show } = project();
    const [a, b, c] = [add({ dur: 100 }), add({ dur: 50 }), add({ dur: 20 })];
    run({ op: "move", id: a, start: 150, insert: true });
    expect(show()).toEqual([`${b} 0+50@0`, `${a} 50+100@0`, `${c} 150+20@0`]);
    run({ op: "move", id: c, start: 0, insert: true });
    expect(show()).toEqual([`${c} 0+20@0`, `${b} 20+50@0`, `${a} 70+100@0`]);
  });

  it("goes to a new track in the same batch, and the emptied one is removed", () => {
    const { tl, run, add } = project();
    add();
    const t = add({ type: "text", dur: 30, props: { text: "Hi" } });
    const old = tl.store.clip(t)!.trackId;
    const r = run(
      { op: "add_track", kind: "visual", as: "tmp_t" },
      { op: "move", id: t, trackId: "tmp_t", start: 40 },
    );
    expect(tl.store.clip(t)).toMatchObject({ trackId: r.ids.tmp_t, start: 40 });
    expect(tl.store.track(old)).toBeUndefined();
  });

  it("refuses the wrong kind of track and a taken place", () => {
    const { run, add } = project();
    add();
    const b = add();
    const r = run(
      { op: "move", id: b, trackId: "audio-1", start: 0 },
      { op: "move", id: b, start: 200 },
    );
    expect(r.errors.map((e) => e.message)).toEqual([
      "video clips cannot go on the audio track audio-1",
      "frames 200 to 500 overlap clip n1 on track video-1",
    ]);
  });
});

describe("delete, duplicate, gaps", () => {
  it("leaves a gap, or closes it", () => {
    const { run, add, show } = project();
    const [a, b, c] = [add({ dur: 30 }), add({ dur: 30 }), add({ dur: 30 })];
    run({ op: "delete", id: b });
    expect(show()).toEqual([`${a} 0+30@0`, `${c} 60+30@0`]);
    run({ op: "close_gap", trackId: "video-1", at: 45 });
    expect(show()).toEqual([`${a} 0+30@0`, `${c} 30+30@0`]);
    run({ op: "delete", id: a, ripple: true });
    expect(show()).toEqual([`${c} 0+30@0`]);
  });

  it("duplicates into the next place with room", () => {
    const { run, add, show } = project();
    const a = add({ dur: 30 });
    const b = add({ dur: 30 });
    run({ op: "duplicate", id: a });
    expect(show()).toEqual([`${a} 0+30@0`, `${b} 30+30@0`, "n3 60+30@0"]);
  });

  it("takes clips away with their media", () => {
    const { tl, run, add, show } = project();
    add();
    run({ op: "delete_asset", id: "v" });
    expect(show()).toEqual([]);
    tl.history.undo();
    expect(show()).toEqual(["n1 0+300@0"]);
    expect(tl.store.asset("v")).toBeDefined();
  });
});

describe("tracks and project", () => {
  it("reorders layers and keeps the last track of a kind", () => {
    const { tl, run } = project();
    const r = run({ op: "add_track", kind: "visual", as: "tmp_t" });
    const top = r.ids.tmp_t!;
    const ids = () => tl.store.tracks("visual").map((t) => t.id);
    expect(ids()).toEqual(["video-1", top]);
    run({ op: "move_track", id: top, to: { before: "video-1" } });
    expect(ids()).toEqual([top, "video-1"]);
    run({ op: "delete_track", id: top });
    expect(run({ op: "delete_track", id: "video-1" }).errors[0]!.message).toContain("last visual");
  });

  it("changes the frame size and refuses nonsense", () => {
    const { tl, run } = project();
    run({ op: "project", props: { w: 1080, h: 1920 } });
    expect(tl.store.project).toMatchObject({ w: 1080, h: 1920, fps: 30 });
    expect(run({ op: "project", props: { w: 3 } }).errors).toHaveLength(1);
    expect(run({ op: "project", props: { fps: 60 } }).errors).toHaveLength(1);
  });
});

it("rejects a batch that is not one", () => {
  const { run } = project();
  expect(run().errors[0]!.index).toBe(-1);
});
