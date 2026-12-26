import {
  type Asset,
  applyOps,
  type Clip,
  endOf,
  heldBy,
  Timeline,
  type TimelineOpInput,
} from "@arture/video";
import type { Host } from "../../src/video";

const file = (id: string, over: Partial<Asset>): Asset => ({
  id: `hash-${id}`,
  type: "asset",
  kind: "video",
  name: `${id}.mp4`,
  mime: "video/mp4",
  bytes: 1000,
  seconds: 20,
  w: 1920,
  h: 1080,
  sound: true,
  addedAt: 0,
  ...over,
});

// somebody speaks, with a pause from 3 to 4.2 and one from 9 to 10
export const TALK: [number, number][] = [
  [3, 4.2],
  [9, 10],
];

// a talk of 20 seconds on the first track, a song of 60 cut to 20 under it, a photo not used
export function edit() {
  const tl = new Timeline();
  let n = 0;
  tl.newId = () => `n${++n}`;
  tl.seed(1920, 1080);
  const run = (...ops: TimelineOpInput[]) => {
    const r = applyOps(tl, { label: "test", ops }, { origin: "local" });
    if (r.errors[0]) throw new Error(r.errors[0].message);
    return r.ids;
  };
  run(
    { op: "add_asset", asset: file("talk", {}) },
    { op: "add_asset", asset: file("song", { kind: "audio", seconds: 60, w: 0, h: 0 }) },
    { op: "add_asset", asset: file("photo", { kind: "image", seconds: 0, w: 3000, h: 4000 }) },
  );
  const { tmp_talk: talk = "", tmp_song: song = "" } = run(
    { op: "add", as: "tmp_talk", type: "video", props: { asset: "hash-talk" } },
    {
      op: "add",
      as: "tmp_song",
      type: "audio",
      dur: 600,
      props: { asset: "hash-song", fadeOut: 60 },
    },
  );
  tl.history.manager.clear();
  const host: Host = {
    // half its size for each letter, wrapped at w
    size: (c) => {
      if (c.type !== "text") return { w: 1920, h: 1080, dx: 0, dy: 0 };
      const lines = c.text.split("\n").map((l) => l.length * c.size * 0.5);
      const rows = lines.reduce((n, l) => n + Math.ceil(l / c.w), 0);
      const [w, h] = [Math.min(Math.max(...lines), c.w), rows * c.size * (c.lineHeight ?? 1.15)];
      const [across, down] = heldBy(c.anchor);
      return { w, h, dx: (-across * w) / 2, dy: (-down * h) / 2 };
    },
    sound: (asset, from, to) => {
      const l = new Uint8Array(Math.round((to - from) * 100));
      return l.map((_, i) => {
        const t = from + i / 100;
        const still = asset === "hash-talk" && TALK.some(([a, b]) => t >= a && t < b);
        return still ? 2 : 150 + ((i * 37) % 60);
      });
    },
  };
  // "id from-to" in seconds, clip by clip
  const show = (trackId = "video-1") =>
    tl.store.clips(trackId).map((c: Clip) => `${c.start / 30}-${endOf(c) / 30}`);
  return { tl, run, host, talk, song, show };
}
