import { CanvasSink, EncodedPacketSink } from "mediabunny";
import type { MediaPool } from "./pool";

export type Thumb = HTMLCanvasElement | OffscreenCanvas | ImageBitmap;
const HEIGHT = 96;
// about 30 MB of small pictures at most
const MAX = 500;
const BATCH = 12;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

// steps are powers of two seconds, so zooming reuses pictures instead of decoding new ones
export const stepFor = (seconds: number) =>
  2 ** Math.max(-4, Math.floor(Math.log2(Math.max(seconds, 1e-3))));

// small pictures for filmstrips and tiles, decoded a few at a time as they come into view
export class Thumbs {
  private done = new Map<string, Thumb>();
  // newest last; the newest is what is on screen now
  private waiting = new Map<string, { asset: string; at: number; step: number }>();
  private keyTimes = new Map<string, number>();
  private listeners = new Set<() => void>();
  private busy = false;
  private closed = false;

  constructor(private media: MediaPool) {}

  onReady(l: () => void) {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }

  // the picture nearest before `seconds` at this step, asking for it when it is not here yet
  video(asset: string, seconds: number, step: number): Thumb | null {
    const at = Math.floor(seconds / step + 1e-6) * step;
    const key = `${asset}:${step}:${at}`;
    const hit = this.touch(key);
    if (hit) return hit;
    this.waiting.delete(key);
    this.waiting.set(key, { asset, at, step });
    void this.work();
    // a picture from another zoom stands in while it decodes, nearest zoom first
    const other = (s: number) => this.done.get(`${asset}:${s}:${Math.floor(at / s + 1e-6) * s}`);
    for (let k = 2; k <= 1024; k *= 2) {
      const near = other(step * k) ?? other(step / k);
      if (near) return near;
    }
    return null;
  }

  image(asset: string): Thumb | null {
    const hit = this.touch(asset);
    if (hit) return hit;
    this.waiting.set(asset, { asset, at: 0, step: 0 });
    void this.work();
    return null;
  }

  private touch(key: string) {
    const hit = this.done.get(key);
    if (!hit) return null;
    this.done.delete(key);
    this.done.set(key, hit);
    return hit;
  }

  private async work() {
    if (this.busy) return;
    this.busy = true;
    // everything one paint asks for arrives together
    await pause(0);
    while (this.waiting.size && !this.closed) {
      const all = [...this.waiting];
      const { asset, step } = all.at(-1)![1];
      const batch = all.filter(([, w]) => w.asset === asset && w.step === step).slice(-BATCH);
      try {
        if (!step) this.keep(asset, await this.media.smallImage(asset, HEIGHT));
        else await this.decode(asset, step, batch);
      } catch {
        // a missing or broken file has no pictures; its clip says so
      }
      // whatever is still on screen asks again when it repaints; the rest is no longer wanted
      this.waiting.clear();
      for (const l of this.listeners) l();
      await pause(40);
    }
    this.busy = false;
  }

  private async decode(asset: string, step: number, batch: [string, { at: number }][]) {
    const track = await this.media.videoTrack(asset);
    const wanted = batch.map(([key, w]) => ({ key, at: w.at })).sort((a, b) => a.at - b.at);
    // far apart, the key frame before each time is close enough and many times cheaper
    if (step >= 1) {
      const keys = new EncodedPacketSink(track);
      for (const w of wanted) {
        const id = `${asset}:${w.at}`;
        let t = this.keyTimes.get(id);
        if (t === undefined) {
          t = (await keys.getKeyPacket(w.at, { metadataOnly: true }))?.timestamp ?? w.at;
          this.keyTimes.set(id, t);
        }
        if (w.at - t < step) w.at = t;
      }
    }
    const first = await track.getFirstTimestamp();
    const sink = new CanvasSink(track, { height: HEIGHT });
    let i = 0;
    for await (const c of sink.canvasesAtTimestamps(wanted.map((w) => Math.max(first, w.at)))) {
      const { key } = wanted[i++]!;
      if (c) this.keep(key, c.canvas);
      if (this.closed) return;
      if (i % 4 === 0) for (const l of this.listeners) l();
    }
  }

  private keep(key: string, picture: Thumb) {
    this.done.set(key, picture);
    for (const old of this.done.keys()) {
      if (this.done.size <= MAX) return;
      this.done.delete(old);
    }
  }

  close() {
    this.closed = true;
    this.done.clear();
    this.waiting.clear();
    this.listeners.clear();
  }
}
