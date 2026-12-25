import { type Asset, type ClipOf, endOf, sourceAt, timelineAt } from "@arture/video";
import type { Host } from "./host";
import { secs } from "./units";

type Heard = ClipOf<"video"> | ClipOf<"audio">;
const PER = 100;
// a breath stays on either side of what is said
const [AFTER, BEFORE] = [0.14, 0.1];
// a click in a pause does not end it
const BLIP = 0.06;
export const SHORTEST = 0.5;

export const heard = (c: { type: string }, asset: Asset | undefined): c is Heard =>
  "volume" in c && !!asset?.sound;

// what a clip uses of its file, as loudness every hundredth of a second
const stretch = (c: Heard, fps: number) =>
  [Math.max(0, c.in / fps), sourceAt(c, endOf(c)) / fps] as const;
export function levelsOf(c: Heard, fps: number, host: Host) {
  return host.sound(c.asset, ...stretch(c, fps));
}

const loudest = (l: Uint8Array) => [...l].sort((a, b) => a - b)[Math.floor(l.length * 0.9)] ?? 0;
// against the loud parts of the same clip, so a hum under a voice still counts as silence
const floorOf = (l: Uint8Array, level?: number) =>
  level === undefined ? Math.max(3, loudest(l) * 0.12) : 255 * 10 ** (level / 20);

// silent stretches, in hundredths of a second from the start of the levels
export function quiet(l: Uint8Array, shortest = SHORTEST, level?: number) {
  const floor = floorOf(l, level);
  const out: [number, number][] = [];
  l.forEach((v, i) => {
    if (v > floor) return;
    const last = out.at(-1);
    if (last && i - last[1] < BLIP * PER) last[1] = i + 1;
    else out.push([i, i + 1]);
  });
  return out.filter(([a, b]) => b - a >= shortest * PER);
}

export type Pause = readonly [from: number, to: number];
// the pauses in a clip as seconds of the timeline, ready to be cut out
export function pausesOf(
  c: Heard,
  fps: number,
  host: Host,
  { level, shortest }: { level?: number | undefined; shortest?: number | undefined } = {},
): Pause[] | null {
  const l = levelsOf(c, fps, host);
  if (!l) return null;
  const at = (i: number) =>
    Math.max(c.start, Math.min(endOf(c), timelineAt(c, (stretch(c, fps)[0] + i / PER) * fps)));
  // a clip without any sound in it is a picture, not one long pause
  const pauses = quiet(l, shortest, level).filter(([a, b]) => a || b < l.length);
  return pauses.map(([a, b]) => {
    const from = a ? a + AFTER * PER : a;
    const to = b < l.length ? b - BEFORE * PER : b;
    return [secs(at(from), fps), secs(at(to), fps)] as const;
  });
}

const DIGITS = 40;
// how loud a clip is from beginning to end, a digit for each stretch
export function outlineOf(l: Uint8Array, seconds: number) {
  const each = Math.max(1, Math.ceil(seconds / DIGITS));
  const n = Math.max(1, Math.round(seconds / each));
  const digits = Array.from({ length: n }, (_, i) => {
    const part = l.subarray((i * l.length) / n, ((i + 1) * l.length) / n);
    const mean = part.reduce((sum, v) => sum + v, 0) / Math.max(1, part.length);
    return Math.min(9, Math.round((mean / 255) * 12));
  });
  return { each, digits: digits.join("") };
}
