import { type Cut, endOf } from "../model/schema";
import { RATE, type Stereo } from "./pcm";

export interface Segment {
  key: string;
  asset: string;
  // timeline samples
  start: number;
  end: number;
  // source samples minus timeline samples
  offset: number;
  volume: number;
}

// clips cut from the same take in the same place share one key, so one decoder can run through
export const sourceKey = (c: { asset: string; start: number; in: number }) =>
  `${c.asset}:${c.in - c.start}`;

// what is heard: unmuted clips with sound, with splits that line up joined back into one
export function segments(cut: Cut): Segment[] {
  const per = RATE / cut.project.fps;
  const out: Segment[] = [];
  for (const t of cut.tracks) {
    if (t.muted) continue;
    let last = null as Segment | null;
    for (const c of t.clips) {
      if (!("volume" in c) || c.volume <= 0 || !cut.assets[c.asset]?.sound) continue;
      const start = Math.round(c.start * per);
      const end = Math.round(endOf(c) * per);
      const key = sourceKey(c);
      if (last?.key === key && last.end === start && last.volume === c.volume) last.end = end;
      else {
        last = {
          key,
          asset: c.asset,
          start,
          end,
          offset: Math.round((c.in - c.start) * per),
          volume: c.volume,
        };
        out.push(last);
      }
    }
  }
  return out;
}

// 3 ms at each end of a segment, so a hard cut does not click
const EDGE = Math.round(RATE * 0.003);

type Read = (s: Segment, from: number, count: number) => Promise<Stereo>;

// the mix of every segment over [from, from + count), one small stretch at a time
export async function mix(
  list: readonly Segment[],
  from: number,
  count: number,
  read: Read,
): Promise<Stereo> {
  const out: Stereo = [new Float32Array(count), new Float32Array(count)];
  await Promise.all(
    list.map(async (s) => {
      const a = Math.max(from, s.start);
      const b = Math.min(from + count, s.end);
      if (b <= a) return;
      const src = await read(s, a + s.offset, b - a);
      for (let i = 0; i < b - a; i++) {
        const at = a + i;
        const g = s.volume * Math.min(1, (at - s.start + 1) / EDGE, (s.end - at) / EDGE);
        const o = at - from;
        out[0][o]! += src[0][i]! * g;
        out[1][o]! += src[1][i]! * g;
      }
    }),
  );
  for (const ch of out) for (let i = 0; i < count; i++) ch[i] = Math.max(-1, Math.min(1, ch[i]!));
  return out;
}
