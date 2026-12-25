import type { Pcm } from "./pcm";
import type { MediaPool } from "./pool";

export const PEAKS_PER_SECOND = 100;
const TILE = 10;
const COUNT = TILE * PEAKS_PER_SECOND;

// loudest sample in each hundredth of a second, 0 to 255, for the ten seconds from `from`
export function addPeaks(peaks: Uint8Array, from: number, pcm: Pcm) {
  const [l, r] = pcm.planes;
  for (let i = 0; i < l.length; i++) {
    const at = Math.floor((pcm.timestamp + i / pcm.rate - from) * PEAKS_PER_SECOND);
    if (at < 0 || at >= peaks.length) continue;
    const v = Math.min(255, Math.max(Math.abs(l[i]!), Math.abs(r[i]!)) * 255);
    if (v > peaks[at]!) peaks[at] = v;
  }
}

// waveforms, measured ten seconds at a time as they come into view; an hour is 360 KB
export class Peaks {
  private tiles = new Map<string, Uint8Array | null>();
  private waiting: { key: string; asset: string; tile: number }[] = [];
  private listeners = new Set<() => void>();
  private busy = false;
  private closed = false;
  private work: Promise<void> = Promise.resolve();

  constructor(private media: MediaPool) {}

  onReady(l: () => void) {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }

  // the loudest moment between two times, or null while it is being measured
  max(asset: string, from: number, to: number) {
    let best: number | null = null;
    const end = Math.max(to, from + 1 / PEAKS_PER_SECOND);
    for (let tile = Math.floor(from / TILE); tile * TILE < end; tile++) {
      const peaks = this.tile(asset, tile);
      if (!peaks) continue;
      const a = Math.max(0, Math.floor((from - tile * TILE) * PEAKS_PER_SECOND));
      const b = Math.min(COUNT, Math.ceil((end - tile * TILE) * PEAKS_PER_SECOND));
      best ??= 0;
      for (let i = a; i < b; i++) if (peaks[i]! > best) best = peaks[i]!;
    }
    return best === null ? null : best / 255;
  }

  // every hundredth between two times, or null while some of it is being measured
  stretch(asset: string, from: number, to: number) {
    const out = new Uint8Array(Math.max(0, Math.round((to - from) * PEAKS_PER_SECOND)));
    const first = Math.round(from * PEAKS_PER_SECOND);
    let all = true;
    for (let tile = Math.floor(first / COUNT); tile * COUNT < first + out.length; tile++) {
      const peaks = this.tile(asset, tile);
      if (!peaks) all = false;
      else if (all) {
        const at = tile * COUNT - first;
        out.set(peaks.subarray(Math.max(0, -at), out.length - at), Math.max(0, at));
      }
    }
    return all ? out : null;
  }

  // when all that was asked for so far is measured
  measured() {
    return this.work;
  }

  private tile(asset: string, tile: number) {
    const key = `${asset}:${tile}`;
    const hit = this.tiles.get(key);
    if (hit !== undefined) return hit;
    this.tiles.set(key, null);
    this.waiting.push({ key, asset, tile });
    if (!this.busy) this.work = this.measure();
    return null;
  }

  private async measure() {
    this.busy = true;
    while (this.waiting.length && !this.closed) {
      const { key, asset, tile } = this.waiting.shift()!;
      const from = tile * TILE;
      const peaks = new Uint8Array(COUNT);
      try {
        for await (const pcm of this.media.sound(asset)(from, from + TILE))
          addPeaks(peaks, from, pcm);
      } catch {
        // drawn as silence
      }
      this.tiles.set(key, peaks);
      for (const l of this.listeners) l();
    }
    this.busy = false;
  }

  close() {
    this.closed = true;
    this.waiting = [];
    this.listeners.clear();
  }
}
