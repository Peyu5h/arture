import { type Asset, applyOps, Timeline, type TimelineOpInput } from "../../src";

export const asset = (id: string, over: Partial<Asset> = {}): Asset => ({
  id,
  type: "asset",
  kind: "video",
  name: `${id}.mp4`,
  mime: "video/mp4",
  bytes: 1000,
  seconds: 10,
  w: 1920,
  h: 1080,
  sound: true,
  addedAt: 0,
  ...over,
});

// a project with one 10 second video "v", one 60 second song "a" and a photo "i"
export function project() {
  const tl = new Timeline();
  let n = 0;
  tl.newId = () => `n${++n}`;
  tl.seed(1920, 1080);
  const run = (...ops: TimelineOpInput[]) =>
    applyOps(tl, { label: "test", ops }, { origin: "local" });
  run(
    { op: "add_asset", asset: asset("v") },
    { op: "add_asset", asset: asset("a", { kind: "audio", mime: "audio/mpeg", seconds: 60 }) },
    { op: "add_asset", asset: asset("i", { kind: "image", mime: "image/png", seconds: 0 }) },
  );
  tl.history.manager.clear();
  const add = (over: Partial<Extract<TimelineOpInput, { op: "add" }>> = {}) => {
    const r = run({ op: "add", as: "tmp_c", type: "video", props: { asset: "v" }, ...over });
    if (r.errors.length) throw new Error(r.errors[0]!.message);
    return r.ids.tmp_c!;
  };
  // "id start+dur@in" per clip, back track first
  const show = (trackId = "video-1") =>
    tl.store.clips(trackId).map((c) => `${c.id} ${c.start}+${c.dur}${"in" in c ? `@${c.in}` : ""}`);
  return { tl, run, add, show };
}
