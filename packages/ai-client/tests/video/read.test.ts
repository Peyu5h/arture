import { expect, it } from "vitest";
import { editTimeline, outline, runVideoTool } from "../../src/video";
import { edit } from "./fixture";

it("reads as one line for each clip, with what differs from plain", () => {
  const { tl, host, talk, song } = edit();
  const title = {
    op: "add",
    type: "text",
    start: 1,
    dur: 2.5,
    text: "Day one",
    size: 150,
    enter: { type: "rise", dur: 0.5 },
  };
  const r = editTimeline(
    tl,
    { label: "x", ops: [title, { op: "trim", id: talk, edge: "start", to: 2 }] },
    host,
  );
  const text = "ids" in r ? [...tl.store.allClips()].find((c) => c.type === "text")! : undefined;
  tl.select([song]);
  expect(outline(tl, { ...host, playhead: 45, name: "Harbour" }).split("\n")).toEqual([
    '"Harbour", 1920x1080, 30 fps, 20 s long',
    "playhead at 1.5",
    `selected: ${song}`,
    "tracks, back to front:",
    "audio-1 (audio)",
    `  ${song} audio "song.mp4" 0 to 20; from 0 of 60 s; {"fadeOut":2}; loudness per 1 s 88888888888888888888`,
    "video-1 (visual)",
    "  gap 0 to 2",
    `  ${talk} video "talk.mp4" 2 to 20; from 2 of 20 s; loudness per 1 s 807888808888888888; pauses [[3.14,4.1],[9.14,9.9]]`,
    `${text!.trackId} (visual)`,
    `  ${text!.id} text "Day one" 1 to 3.5; {"enter":{"type":"rise","dur":0.5},"size":150}; 525x173 px`,
    "files:",
    '  "photo.mp4" image 3000x4000, not in the edit',
    '  "song.mp4" audio 60 s',
    '  "talk.mp4" video 1920x1080 20 s',
  ]);
});

it("shows a part of a long edit, and says how much more there is", () => {
  const { tl, host, talk } = edit();
  const ops = Array.from({ length: 80 }, (_, i) => ({
    op: "split",
    id: talk,
    at: 19.8 - i * 0.24,
  }));
  editTimeline(tl, { label: "x", ops }, host);
  expect(outline(tl, host)).toMatch(/21 more clips; read_timeline with from and to/);
  const part = runVideoTool(tl, "read_timeline", { from: 5, to: 6 }, host);
  expect("timeline" in part && part.timeline?.match(/ video /g)).toHaveLength(6);
});
