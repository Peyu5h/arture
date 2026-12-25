import type { Span } from "../captions/words";
import { type Cut, lengthOf } from "../model/schema";
import { mix, segments } from "./mix";
import { type PcmSource, RATE } from "./pcm";
import { Voices } from "./voices";

// what speech models work at
export const HEARD_RATE = 16_000;
const EVERY = RATE / HEARD_RATE;
// samples either side that decide one output sample
const REACH = 24;

// lets through what the lower rate can hold; without it hisses fold down into the voice
const FILTER = (() => {
  const cut = 7200 / RATE;
  const taps = Array.from({ length: REACH * 2 + 1 }, (_, i) => {
    const t = i - REACH;
    const sinc = t ? Math.sin(2 * Math.PI * cut * t) / (Math.PI * t) : 2 * cut;
    return sinc * (0.54 + 0.46 * Math.cos((Math.PI * t) / REACH));
  });
  const all = taps.reduce((a, b) => a + b);
  return Float32Array.from(taps, (t) => t / all);
})();

// the sound of a whole edit as speech models want it: one channel at 16 kHz, a second at a time
export async function* hear(
  cut: Cut,
  sound: (asset: string) => PcmSource,
  signal?: AbortSignal,
): AsyncGenerator<Float32Array> {
  const heard = segments(cut);
  const voices = new Voices(sound);
  const samples = Math.round((lengthOf(cut) / cut.project.fps) * RATE);
  let rest = new Float32Array(REACH);
  try {
    for (let from = 0; from < samples; from += RATE) {
      signal?.throwIfAborted();
      const count = Math.min(RATE, samples - from);
      const [left, right] = await mix(heard, from, count, voices.read);
      voices.past(heard, from + count);
      const last = from + count >= samples;
      const all = new Float32Array(rest.length + count + (last ? REACH : 0));
      all.set(rest);
      for (let i = 0; i < count; i++) all[rest.length + i] = (left[i]! + right[i]!) / 2;
      const out = new Float32Array(Math.max(0, Math.ceil((all.length - REACH * 2) / EVERY)));
      for (let i = 0; i < out.length; i++) {
        let sum = 0;
        for (let k = 0; k < FILTER.length; k++) sum += all[i * EVERY + k]! * FILTER[k]!;
        out[i] = sum;
      }
      rest = all.slice(out.length * EVERY);
      yield out;
    }
  } finally {
    voices.close();
  }
}

// how loud each hundredth of a second is
const HOP = HEARD_RATE / 100;
export function levels(samples: Float32Array) {
  const out = new Float32Array(Math.floor(samples.length / HOP));
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    for (let k = i * HOP; k < (i + 1) * HOP; k++) sum += samples[k]! ** 2;
    out[i] = Math.sqrt(sum / HOP);
  }
  return out;
}

function joined(parts: readonly Float32Array[]) {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

export interface Piece {
  // seconds into the edit
  from: number;
  samples: Float32Array;
}
const SILENT = 0.002;
const QUIET = 20;

// cuts sound into pieces of at most so many seconds, each ending where it is quietest, so no
// word is in two. pieces with nothing in them are left out
export async function* pieces(
  sound: AsyncIterable<Float32Array>,
  most: number,
): AsyncGenerator<Piece> {
  let held: Float32Array[] = [];
  let long = 0;
  let from = 0;
  const cutAt = (all: Float32Array, at: number): Piece[] => {
    const piece = { from, samples: all.slice(0, at) };
    held = [all.slice(at)];
    long = all.length - at;
    from += at / HEARD_RATE;
    return levels(piece.samples).some((l) => l > SILENT) ? [piece] : [];
  };
  for await (const part of sound) {
    held.push(part);
    long += part.length;
    if (long < most * HEARD_RATE) continue;
    const all = joined(held);
    const loud = levels(all);
    let best = loud.length;
    let least = Number.POSITIVE_INFINITY;
    for (let i = Math.floor(loud.length * 0.6); i + QUIET <= most * 100; i++) {
      let sum = 0;
      for (let k = i; k < i + QUIET; k++) sum += loud[k]!;
      // the later of two equal silences, so pieces are as long as they may be
      if (sum <= least) [least, best] = [sum, i + QUIET / 2];
    }
    yield* cutAt(all, best * HOP);
  }
  if (long) yield* cutAt(joined(held), long);
}

// the stretches with sound in them, in seconds, without the pauses worth noticing
export async function soundSpans(sound: AsyncIterable<Float32Array>): Promise<Span[]> {
  const loud: number[] = [];
  let rest = new Float32Array(0);
  for await (const part of sound) {
    const all = joined([rest, part]);
    const l = levels(all);
    loud.push(...l);
    rest = all.slice(l.length * HOP);
  }
  // against the loud parts, so a hum under a voice counts as silence
  const usual = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.9)] ?? 0;
  const floor = Math.max(SILENT, usual * 0.1);
  const spans: [number, number][] = [];
  loud.forEach((l, i) => {
    if (l <= floor) return;
    const last = spans.at(-1);
    if (last && i - last[1] < 30) last[1] = i + 1;
    else spans.push([i, i + 1]);
  });
  return spans.filter(([a, b]) => b - a >= 8).map(([a, b]) => [a / 100, b / 100]);
}

// 16 bit wav, which every service reads
export function wav(samples: Float32Array) {
  const bytes = samples.length * 2;
  const out = new DataView(new ArrayBuffer(44 + bytes));
  const text = (at: number, s: string) =>
    [...s].forEach((c, i) => {
      out.setUint8(at + i, c.charCodeAt(0));
    });
  text(0, "RIFF");
  out.setUint32(4, 36 + bytes, true);
  text(8, "WAVEfmt ");
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, 1, true);
  out.setUint32(24, HEARD_RATE, true);
  out.setUint32(28, HEARD_RATE * 2, true);
  out.setUint16(32, 2, true);
  out.setUint16(34, 16, true);
  text(36, "data");
  out.setUint32(40, bytes, true);
  samples.forEach((s, i) => {
    out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true);
  });
  return out.buffer as ArrayBuffer;
}
