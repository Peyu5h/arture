import type { VideoSample } from "mediabunny";
import { FrameReader } from "../media/frames";
import { sourceKey } from "../media/mix";
import type { MediaPool } from "../media/pool";
import type { ClipOf, Cut } from "../model/schema";
import { type Ctx, compose, layersAt } from "./compose";

type Video = ClipOf<"video">;
// decoders kept warm while scrubbing about; each holds ten frames at most
const IDLE = 2;

// the middle of the frame, so sources with slightly rounded times never skip or repeat
const timeIn = (c: Video, frame: number, fps: number) => (c.in + frame - c.start + 0.5) / fps;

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

  // starts what this frame needs, and opens clips that begin within `ahead` frames
  prepare(cut: Cut, frame: number, ahead = 0) {
    const { fps } = cut.project;
    const needed = new Set<string>();
    if (ahead)
      for (const t of cut.tracks)
        for (const c of t.hidden ? [] : t.clips) {
          if (c.type !== "video" || c.start <= frame || c.start > frame + ahead) continue;
          const key = sourceKey(c);
          // a take already running will simply reach this clip
          if (
            needed.has(key) ||
            layersAt(cut, frame).some((l) => l.type === "video" && sourceKey(l) === key)
          )
            continue;
          needed.add(key);
          this.reader(c).peek(timeIn(c, c.start, fps));
        }
    for (const c of layersAt(cut, frame)) {
      if (c.type !== "video") continue;
      needed.add(sourceKey(c));
      const r = this.reader(c);
      r.peek(timeIn(c, frame, fps));
      if (!r.ready(timeIn(c, frame, fps))) this.late++;
    }
    this.closeIdle(needed);
  }

  // waits until every picture for this frame is decoded; answers with what could not be, if anything
  async ready(cut: Cut, frame: number): Promise<string | null> {
    this.prepare(cut, frame);
    const failed = await Promise.all(
      layersAt(cut, frame).map(async (c) => {
        if (c.type === "text") return null;
        let ok = true;
        if (c.type === "video") {
          const r = this.reader(c);
          await r.at(timeIn(c, frame, cut.project.fps));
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
      c.type === "video"
        ? this.reader(c).peek(timeIn(c, frame, cut.project.fps))
        : this.media.image(c.asset),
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
