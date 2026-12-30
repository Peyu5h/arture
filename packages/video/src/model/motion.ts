import { type Clip, isVisual } from "./schema";
import type { Loop, Motion, MotionType, Side } from "./style";

const clamp = (t: number) => Math.max(0, Math.min(1, t));

// how far something is into its first `up` frames and how far from done with its last `down`; when
// there is no room for both, the first keeps its length and the second is squeezed
function ends(dur: number, up: number, down: number, at: number) {
  const first = Math.min(up, dur);
  const last = Math.min(down, dur - first);
  return [first ? clamp(at / first) : 1, last ? clamp((dur - at) / last) : 1] as const;
}

// how much of a clip its fades leave, 0 to 1; `at` counts from its start
export const fadeAt = (c: Pick<Clip, "dur" | "fadeIn" | "fadeOut">, at: number) =>
  Math.min(...ends(c.dur, c.fadeIn, c.fadeOut, at));

type Ends = { dur: number; enter?: Motion | undefined; exit?: Motion | undefined };
// `p` is 0 when it is not there and 1 when it is
// the side a motion comes from when none is given
export const sideOf = (type: MotionType): Side =>
  type === "mask" ? "down" : type === "bounce" ? "up" : "left";
export type Moment = Omit<Motion, "dur"> & { p: number; leaving: boolean };

// the entrance or exit a clip is in the middle of
export function motionAt(c: Ends, at: number): Moment | null {
  const [here, left] = ends(c.dur, c.enter?.dur ?? 0, c.exit?.dur ?? 0, at);
  const moment = ({ dur: _, ...m }: Motion, p: number, leaving: boolean) => ({ ...m, p, leaving });
  if (c.enter && here < 1) return moment(c.enter, here, false);
  if (c.exit && left < 1) return moment(c.exit, left, true);
  return null;
}

const sides = (c: Clip) => {
  const [enter, exit] = isVisual(c) ? [c.enter?.dur ?? 0, c.exit?.dur ?? 0] : [0, 0];
  return [Math.max(c.fadeIn, enter), Math.max(c.fadeOut, exit)] as const;
};
// the first frame a clip is all there, past its entrance; its middle when it never is
export function restAt(c: Clip) {
  const [into, away] = sides(c);
  return into + away < c.dur ? into : Math.floor(c.dur / 2);
}
export const atRest = (c: Clip, at: number) => {
  const [into, away] = sides(c);
  return at === restAt(c) || (at >= into && at < c.dur - away);
};
// what takes a clip's comings and goings away, for working on it as it stands
export const STILL = {
  ...{ fadeIn: 0, fadeOut: 0 },
  ...{ enter: undefined, exit: undefined, loop: undefined },
} as const;
// where a loop has got to: moves in parts of the clip's own measure, a turn in degrees
export function loopAt(loop: Loop | undefined, at: number) {
  const rest = { x: 0, y: 0, scale: 1, turn: 0, alpha: 1 };
  if (!loop) return rest;
  const round = at / loop.dur;
  const wave = (k = 1) => Math.sin(round * Math.PI * 2 * k);
  switch (loop.type) {
    case "pulse":
      return { ...rest, scale: 1 + 0.04 * wave() };
    case "drift":
      return { ...rest, x: 0.16 * wave(), y: 0.07 * wave(2) };
    case "bob":
      return { ...rest, y: -0.12 * wave() };
    case "sway":
      return { ...rest, turn: 4 * wave() };
    case "spin":
      return { ...rest, turn: 360 * round };
    // in and out again, so one round over twice a clip's length is one slow push in
    case "zoom":
      return { ...rest, scale: 1.1 - 0.1 * Math.cos(round * Math.PI * 2) };
    case "heartbeat": {
      const t = round - Math.floor(round);
      const beat = (from: number) => Math.exp(-(((t - from) / 0.07) ** 2));
      return { ...rest, scale: 1 + 0.12 * beat(0.15) + 0.07 * beat(0.38) };
    }
    case "shake":
      return { ...rest, x: 0.03 * wave(5) + 0.02 * wave(8), y: 0.025 * wave(7), turn: wave(6) };
    case "jump":
      return { ...rest, y: -0.22 * Math.abs(Math.sin(round * Math.PI)) };
    case "blink":
      return { ...rest, alpha: 0.5 + 0.5 * Math.cos(round * Math.PI * 2) };
  }
}
