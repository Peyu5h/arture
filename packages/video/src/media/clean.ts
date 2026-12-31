import { Fft } from "./fft";
import { RATE, type Stereo } from "./pcm";

const SIZE = 2048;
const HOP = SIZE / 4;
const BINS = SIZE / 2 + 1;
// under this there is no voice, only rumble
const LOWEST = Math.round((75 / RATE) * SIZE);
// the root of a hann window, used before and after, adds up to two over four steps
const WINDOW = Float32Array.from({ length: SIZE }, (_, i) => Math.sin((Math.PI * i) / SIZE));
const fft = new Fft(SIZE);
type Frame = { re: Float32Array; im: Float32Array };
const frame = (): Frame => ({ re: new Float32Array(SIZE), im: new Float32Array(SIZE) });

// two channels go through one transform, one as the real part and one as the imaginary
function toBins({ re, im }: Frame, [l, r]: Stereo, from: number) {
  for (let i = 0; i < SIZE; i++) {
    re[i] = l[from + i]! * WINDOW[i]!;
    im[i] = r[from + i]! * WINDOW[i]!;
  }
  fft.forward(re, im);
}
// how strong both channels together are at a pitch
const strength = ({ re, im }: Frame, k: number) => {
  const n = (SIZE - k) % SIZE;
  return re[k]! ** 2 + im[k]! ** 2 + re[n]! ** 2 + im[n]! ** 2;
};

// what is there when nobody speaks: the quiet end of every pitch, over all that was looked at
export class Noise {
  private seen: Float32Array[] = [];
  private f = frame();

  listen(sound: Stereo) {
    for (let at = 0; at + SIZE <= sound[0].length; at += SIZE) {
      toBins(this.f, sound, at);
      const all = Float32Array.from({ length: BINS }, (_, k) => strength(this.f, k));
      // a file that is truly silent in places says nothing about its noise
      if (all.some((v) => v > 1e-7)) this.seen.push(all);
    }
  }
  profile(): Float32Array {
    const PART = 0.15;
    // the strength of noise falls away evenly, so its quiet end says how strong it is on average
    const scale = 1 / -Math.log(1 - PART);
    return Float32Array.from({ length: BINS }, (_, k) => {
      const all = this.seen.map((s) => s[k]!).sort((a, b) => a - b);
      return (all[Math.floor(all.length * PART)] ?? 0) * scale;
    });
  }
}

// quieter than this it would sound cut out
const FLOOR = 0.07;
const OVER = 2.2;
const RELEASE = 0.6;

// takes a steady noise out of sound that comes in pieces of any length. what goes in comes out
// again, the same length in all
export class Cleaner {
  private held: Stereo = [new Float32Array(SIZE - HOP), new Float32Array(SIZE - HOP)];
  private sum: Stereo = [new Float32Array(SIZE), new Float32Array(SIZE)];
  private gain = new Float32Array(BINS).fill(1);
  private raw = new Float32Array(BINS);
  private f = frame();
  private early = SIZE - HOP;
  private owed = 0;

  constructor(private noise: Float32Array) {}

  push(sound: Stereo): Stereo {
    this.owed += sound[0].length;
    return this.run(sound);
  }
  // what is still inside
  end(): Stereo {
    const out = this.run([new Float32Array(SIZE * 2), new Float32Array(SIZE * 2)], this.owed);
    return out;
  }

  private run(sound: Stereo, most = Number.POSITIVE_INFINITY): Stereo {
    const all = this.held.map((h, ch) => {
      const next = new Float32Array(h.length + sound[ch]!.length);
      next.set(h);
      next.set(sound[ch]!, h.length);
      return next;
    }) as Stereo;
    const steps = Math.max(0, Math.floor((all[0].length - SIZE) / HOP) + 1);
    const out: Stereo = [new Float32Array(steps * HOP), new Float32Array(steps * HOP)];
    for (let i = 0; i < steps; i++) this.step(all, i * HOP, out);
    this.held = [all[0].slice(steps * HOP), all[1].slice(steps * HOP)];
    // the first of it is what was put in front
    const skip = Math.min(this.early, out[0].length);
    this.early -= skip;
    const count = Math.min(out[0].length - skip, most);
    this.owed -= count;
    return [out[0].slice(skip, skip + count), out[1].slice(skip, skip + count)];
  }

  private step(all: Stereo, at: number, out: Stereo) {
    const { f, gain, raw, noise, sum } = this;
    toBins(f, all, at);
    for (let k = 0; k < BINS; k++) {
      const over = 1 - (noise[k]! * OVER) / (strength(f, k) + 1e-12);
      raw[k] = k < LOWEST ? 0 : Math.max(FLOOR, Math.sqrt(Math.max(0, over)));
    }
    for (let k = 0; k < BINS; k++) {
      // beside its neighbours and over time, or single pitches would twinkle
      const near = (raw[Math.max(0, k - 1)]! + raw[k]! * 2 + raw[Math.min(BINS - 1, k + 1)]!) / 4;
      gain[k] = near > gain[k]! ? near : gain[k]! * RELEASE + near * (1 - RELEASE);
      for (const i of k && k < SIZE / 2 ? [k, SIZE - k] : [k]) {
        f.re[i] = f.re[i]! * gain[k]!;
        f.im[i] = f.im[i]! * gain[k]!;
      }
    }
    fft.inverse(f.re, f.im);
    for (const [ch, part] of [f.re, f.im].entries()) {
      const s = sum[ch]!;
      for (let i = 0; i < SIZE; i++) s[i] = s[i]! + (part[i]! * WINDOW[i]!) / 2;
      out[ch]!.set(s.subarray(0, HOP), at);
      s.copyWithin(0, HOP);
      s.fill(0, SIZE - HOP);
    }
  }
}
