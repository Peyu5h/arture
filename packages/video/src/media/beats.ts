import { PEAKS_PER_SECOND as PER } from "./peaks";

// the usual range of music, in beats a minute
const [SLOWEST, FASTEST] = [70, 170];
const LIKELY = 120;
// how much a beat may stray from an even step before it counts against it
const TIGHT = 100;
const SHORTEST = 4;

// how suddenly it gets louder at each hundredth of a second, against how much it does nearby
function onsets(levels: Uint8Array): Float32Array {
  const loud = Float32Array.from(levels, (v) => Math.log1p(v / 8));
  const rise = new Float32Array(loud.length);
  for (let i = 3; i < loud.length; i++)
    rise[i] = Math.max(0, loud[i]! - (loud[i - 1]! + loud[i - 2]! + loud[i - 3]!) / 3);
  const wide = PER / 2;
  let sum = 0;
  const out = new Float32Array(rise.length);
  for (let i = -wide; i < rise.length; i++) {
    sum += rise[i + wide] ?? 0;
    sum -= rise[i - wide - 1] ?? 0;
    if (i >= 0) out[i] = Math.max(0, rise[i]! - (sum / (wide * 2 + 1)) * 1.4);
  }
  return out;
}

// hundredths of a second from beat to beat: where the sound is most like itself a step later
function stepOf(rise: Float32Array): number {
  const like = (lag: number) => {
    let sum = 0;
    for (let i = lag; i < rise.length; i++) sum += rise[i]! * rise[i - lag]!;
    return sum / (rise.length - lag);
  };
  let [best, step] = [0, 0];
  for (let lag = Math.round((60 / FASTEST) * PER); lag <= (60 / SLOWEST) * PER; lag++) {
    // half and double the speed fit as well, so the one people tap to is preferred
    const away = Math.log2((60 * PER) / lag / LIKELY);
    const score = (like(lag) + 0.5 * like(lag * 2)) * Math.exp(-0.5 * (away / 0.7) ** 2);
    if (score > best) [best, step] = [score, lag];
  }
  return step;
}

// the beats of some music as seconds from the start of its levels, or none where there is no pulse.
// the best chain of sudden sounds with an even step between them, as in ellis, 2007
export function beatsOf(levels: Uint8Array): number[] {
  if (levels.length < SHORTEST * PER) return [];
  const rise = onsets(levels);
  const step = stepOf(rise);
  if (!step) return [];
  const usual = Math.sqrt(rise.reduce((a, v) => a + v * v, 0) / rise.length) || 1;
  const score = new Float32Array(rise.length);
  const from = new Int32Array(rise.length).fill(-1);
  for (let i = 0; i < rise.length; i++) {
    let best = 0;
    for (let k = i - step * 2; k <= i - Math.floor(step / 2); k++) {
      if (k < 0) continue;
      const s = score[k]! - TIGHT * Math.log((i - k) / step) ** 2;
      if (s > best) [best, from[i]] = [s, k];
    }
    score[i] = rise[i]! / usual + best;
  }
  let at = score.length - 1;
  for (let i = Math.max(0, score.length - step); i < score.length; i++)
    if (score[i]! > score[at]!) at = i;
  const beats: number[] = [];
  for (; at >= 0; at = from[at]!) beats.push(at / PER);
  return beats.reverse();
}
