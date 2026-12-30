import { valueAt } from "../model/keys";
import { fadeAt } from "../model/motion";
import { type Clip, type Cut, endOf, HEARD_UP_TO } from "../model/schema";
import { sourceAt, sourceFrames, timelineAt } from "../model/source";
import { type Join, joinInto } from "../model/transition";
import { RATE, type Stereo } from "./pcm";

export interface Segment {
  key: string;
  asset: string;
  // timeline samples
  start: number;
  end: number;
  // samples of the source as played, at its speed, minus timeline samples
  offset: number;
  speed: number;
  // how loud it is at a timeline sample
  gain: (at: number) => number;
  // a loop goes straight on from the part before, or into the part after
  before?: boolean;
  after?: boolean;
}
type Sound = Extract<Clip, { volume: number }>;

// how loud a clip plays at a frame of the timeline, before any transition
export const loudness = (c: Sound, frame: number) =>
  !audible(c) ? 0 : valueAt(c, "volume", frame - c.start) * fadeAt(c, frame - c.start);

// clips cut from the same take in the same place share one key, so one decoder can run through
export function sourceKey(c: Sound) {
  // a changing speed belongs to one clip alone
  if ("ramp" in c && c.ramp) return `${c.asset}:${c.in}@${c.start}-${c.dur}`;
  const line = `${c.asset}:${Math.round(sourceAt(c, 0) * 1000) / 1000}`;
  if ("still" in c && c.still) return `${line} still`;
  return speedOf(c) === 1 ? line : `${line}@${speedOf(c)}`;
}
const speedOf = (c: Sound) => ("speed" in c ? c.speed : 1);
// too fast or never the same speed twice, it is only noise
export const audible = (c: Sound) => speedOf(c) <= HEARD_UP_TO && !("ramp" in c && c.ramp);

// what is heard: unmuted clips with sound, with splits that line up joined back into one
export function segments(cut: Cut): Segment[] {
  const { fps } = cut.project;
  const per = RATE / fps;
  const out: Segment[] = [];
  for (const t of cut.tracks) {
    if (t.muted) continue;
    let last = null as (Segment & { clip: Sound }) | null;
    t.clips.forEach((c, i) => {
      if (!("volume" in c) || ("still" in c && c.still)) return;
      const asset = cut.assets[c.asset];
      if (!asset?.sound || (c.volume <= 0 && !c.keys?.volume)) return;
      const speed = speedOf(c);
      if (!audible(c)) return;
      const [into, away] = [sounding(joinInto(t.clips, i)), sounding(joinInto(t.clips, i + 1))];
      // a transition is heard past the cut too, as far as the source goes
      const first = Math.max(into?.from ?? c.start, timelineAt(c, 0));
      const end = away ? away.from + away.dur : endOf(c);
      const start = Math.round(first * per);
      const stop = Math.round(Math.min(end, timelineAt(c, sourceFrames(asset, fps))) * per);
      const gain = (at: number) => loudness(c, at / per) * share(at / per, into, away);
      const key = sourceKey(c);
      if (last?.key === key && last.end === start && runsOn(last.clip, c)) {
        const before = last.gain;
        last.gain = (at) => (at < start ? before(at) : gain(at));
        last.end = stop;
        last.clip = c;
        return;
      }
      const offset = Math.round(0 - timelineAt(c, 0) * per);
      const before = !!last && last.end === start && loops(last.clip, c, sourceFrames(asset, fps));
      if (before) last!.after = true;
      const seg = { key, asset: c.asset, start, end: stop, offset, speed, gain, clip: c };
      last = before ? { ...seg, before } : seg;
      out.push(last);
    });
  }
  return out;
}

// nothing changes at the cut, so there is no click to hide
const runsOn = (a: Sound, b: Sound) => Math.abs(loudness(a, b.start) - loudness(b, b.start)) < 1e-6;
const loops = (a: Sound, b: Sound, source: number) =>
  a.asset === b.asset && b.in === 0 && sourceAt(a, endOf(a)) === source && runsOn(a, b);

// between two parts of one take the sound just runs on
const sounding = (j: Join | null) =>
  j && "volume" in j.out && "volume" in j.into && sourceKey(j.out) === sourceKey(j.into) ? null : j;

// equal power, so the middle of a transition is not a dip in loudness
function share(frame: number, into: Join | null, away: Join | null) {
  const through = (j: Join) => Math.max(0, Math.min(1, (frame - j.from) / j.dur)) * (Math.PI / 2);
  return (into ? Math.sin(through(into)) : 1) * (away ? Math.cos(through(away)) : 1);
}

// 3 ms at each end of a segment, so a hard cut does not click
const EDGE = Math.round(RATE * 0.003);
// loudness is worked out once a millisecond and runs straight in between
const STEP = RATE / 1000;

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
      let [g0, g1] = [0, 0];
      for (let i = 0; i < b - a; i++) {
        const at = a + i;
        const into = at % STEP;
        if (!i || !into) {
          g0 = s.gain(at - into);
          g1 = s.gain(at - into + STEP);
        }
        const edge = Math.min(
          1,
          s.before ? 1 : (at - s.start + 1) / EDGE,
          s.after ? 1 : (s.end - at) / EDGE,
        );
        const g = (g0 + ((g1 - g0) * into) / STEP) * edge;
        const o = at - from;
        out[0][o]! += src[0][i]! * g;
        out[1][o]! += src[1][i]! * g;
      }
    }),
  );
  for (const ch of out) for (let i = 0; i < count; i++) ch[i] = Math.max(-1, Math.min(1, ch[i]!));
  return out;
}
