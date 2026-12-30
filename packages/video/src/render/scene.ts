import type { VideoSample } from "mediabunny";
import { FrameReader } from "../media/frames";
import { sourceKey } from "../media/mix";
import type { MediaPool } from "../media/pool";
import type { ClipOf, Cut } from "../model/schema";
import { sourceAt, sourceFrames } from "../model/source";
import { joinInto } from "../model/transition";
import { type Ctx, clipsAt, compose } from "./compose";
import { missing } from "./picture";

type Video = ClipOf<"video">;
// decoders kept warm while scrubbing about; each holds ten frames at most
const IDLE = 2;

// seconds into the source; past either end, where a transition may ask, the last picture there holds
function timeIn(cut: Cut, c: Video, frame: number) {
  const { fps } = cut.project;
  const asset = cut.assets[c.asset];
  const last = asset ? sourceFrames(asset, fps) - 0.5 : Number.POSITIVE_INFINITY;
  // the middle of the frame and a hair more, so rounded times in a file never skip or repeat a
  // picture, even at speeds where the middle falls on the line between two
  return Math.max(0, Math.min(last, sourceAt(c, frame + 0.5) + 0.02)) / fps;
}

// the decoders behind a cut: one per take on show, plus those about to start
export class Scene {
  private readers = new Map<string, FrameReader<VideoSample>>();
  late = 0;

  constructor(
    private media: MediaPool,
    private onFrame: () => void = () => {},
  ) {}

  private reader(c: Video) {
    const key = sourceKey(c);
    let r = this.readers.get(key);
    if (r) this.readers.delete(key);
    else r = new FrameReader(this.media.frames(c.asset), this.onFrame);
    this.readers.set(key, r);
    return r;
  }

  // starts what this frame needs, and opens clips that show up within `ahead` frames
  prepare(cut: Cut, frame: number, ahead = 0) {
    // what could not be fetched is asked for again with the next frame
    void missing(cut)?.then(this.onFrame, () => {});
    const now = clipsAt(cut, frame).filter((c) => c.type === "video");
    const needed = new Set(now.map(sourceKey));
    for (const c of now) {
      const t = timeIn(cut, c, frame);
      const r = this.reader(c);
      r.peek(t);
      if (r.late(t)) this.late++;
    }
    for (const t of ahead ? cut.tracks : [])
      t.clips.forEach((c, i) => {
        if (t.hidden || c.type !== "video") return;
        const from = joinInto(t.clips, i)?.from ?? c.start;
        const key = sourceKey(c);
        // a take already running will simply reach this clip
        if (from <= frame || from > frame + ahead || needed.has(key)) return;
        needed.add(key);
        this.reader(c).peek(timeIn(cut, c, from));
      });
    this.closeIdle(needed);
  }

  // waits until every picture for this frame is decoded; answers with what could not be, if anything
  async ready(cut: Cut, frame: number): Promise<string | null> {
    this.prepare(cut, frame);
    await missing(cut);
    const failed = await Promise.all(
      clipsAt(cut, frame).map(async (c) => {
        if (c.type === "text" || c.type === "shape") return null;
        let ok = true;
        if (c.type === "video") {
          const r = this.reader(c);
          await r.at(timeIn(cut, c, frame));
          ok = !r.error;
        } else {
          await this.media.loadImage(c.asset);
          ok = !!this.media.image(c.asset);
        }
        return ok ? null : `"${cut.assets[c.asset]?.name ?? "A file"}" could not be read.`;
      }),
    );
    return failed.find(Boolean) ?? null;
  }

  draw(ctx: Ctx, cut: Cut, frame: number) {
    const k = ctx.canvas.width / cut.project.w;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    compose(ctx, cut, frame, (c) =>
      c.type === "video" ? this.reader(c).peek(timeIn(cut, c, frame)) : this.media.image(c.asset),
    );
  }

  private closeIdle(needed: Set<string>) {
    let idle = this.readers.size - needed.size;
    for (const [key, r] of this.readers) {
      if (idle <= IDLE) return;
      if (needed.has(key)) continue;
      r.close();
      this.readers.delete(key);
      idle--;
    }
  }

  close() {
    for (const r of this.readers.values()) r.close();
    this.readers.clear();
  }
}
