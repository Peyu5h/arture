export const RATE = 48_000;
export type Stereo = [left: Float32Array, right: Float32Array];

// decoded sound as planes, at whatever rate the file has
export interface Pcm {
  readonly timestamp: number;
  readonly rate: number;
  readonly planes: Stereo;
}
export type PcmSource = (from: number, to?: number) => AsyncGenerator<Pcm, void, unknown>;

type Chunk = { start: number; planes: Stereo };
const FAR = 2;

// reads any stretch of a source as 48 kHz stereo, keeping only the chunks around it
export class PcmReader {
  private it: AsyncGenerator<Pcm, void, unknown> | null = null;
  private chunks: Chunk[] = [];
  private rate = RATE;
  private head = 0;
  private tail = 0;
  // the oldest sample still held, and one past the newest, both at the source's rate
  private done = false;
  private queue: Promise<unknown> = Promise.resolve();

  // played faster or slower the pitch goes with it, as on tape
  constructor(
    private source: PcmSource,
    private speed = 1,
  ) {}

  // `from` and `count` are in 48 kHz samples as played; anything outside the file is silence
  read(from: number, count: number): Promise<Stereo> {
    const r = this.queue.then(() => this.readNow(from, count));
    this.queue = r.catch(() => {});
    return r;
  }

  close() {
    void this.it?.return();
    this.it = null;
    this.chunks = [];
  }

  private async readNow(from: number, count: number): Promise<Stereo> {
    const seconds = (from / RATE) * this.speed;
    const at = seconds * this.rate;
    if (!this.it || at < this.tail || at > this.head + FAR * this.rate) await this.seek(seconds);
    const ratio = (this.rate / RATE) * this.speed;
    while (!this.done && this.head < (from + count) * ratio + 2) await this.pull();
    const first = Math.floor(from * ratio) - 1;
    const window = this.window(first, Math.ceil(count * ratio) + 4);
    this.forget(first);
    const out: Stereo = [new Float32Array(count), new Float32Array(count)];
    for (const ch of [0, 1] as const) resample(window[ch], from * ratio - first, ratio, out[ch]);
    return out;
  }

  private async seek(seconds: number) {
    this.close();
    this.it = this.source(Math.max(0, seconds));
    this.done = false;
    // the first chunk says what rate the decoder really puts out
    await this.pull();
    this.tail = Math.floor(seconds * this.rate);
    if (!this.chunks.length) this.head = this.tail;
  }

  private async pull() {
    const r = await this.it!.next();
    if (r.done) {
      this.done = true;
      return;
    }
    const c = r.value;
    if (!this.chunks.length) this.rate = c.rate;
    const start = Math.round(c.timestamp * c.rate);
    // container times are rounded, so chunks that nearly touch are joined exactly
    const joined = this.chunks.length && Math.abs(start - this.head) < c.rate * 0.003;
    const chunk = { start: joined ? this.head : start, planes: c.planes };
    this.chunks.push(chunk);
    this.head = chunk.start + c.planes[0].length;
  }

  private window(first: number, count: number): Stereo {
    const out: Stereo = [new Float32Array(count), new Float32Array(count)];
    for (const c of this.chunks) {
      const a = Math.max(first, c.start);
      const b = Math.min(first + count, c.start + c.planes[0].length);
      if (b <= a) continue;
      for (const ch of [0, 1] as const)
        out[ch].set(c.planes[ch].subarray(a - c.start, b - c.start), a - first);
    }
    return out;
  }

  private forget(before: number) {
    while (
      this.chunks.length > 1 &&
      this.chunks[0]!.start + this.chunks[0]!.planes[0].length < before
    )
      this.chunks.shift();
    // one sample back is still held, for the interpolation at the next join
    this.tail = Math.max(this.tail, before);
  }
}

// cubic interpolation; `offset` is where the first output sample falls in `src`
export function resample(src: Float32Array, offset: number, ratio: number, out: Float32Array) {
  if (ratio === 1 && Number.isInteger(offset)) {
    out.set(src.subarray(offset, offset + out.length));
    return;
  }
  for (let i = 0; i < out.length; i++) {
    const p = offset + i * ratio;
    const k = Math.floor(p);
    const t = p - k;
    const a = src[k - 1] ?? 0;
    const b = src[k] ?? 0;
    const c = src[k + 1] ?? 0;
    const d = src[k + 2] ?? 0;
    out[i] = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  }
}
