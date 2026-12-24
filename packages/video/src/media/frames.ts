// the slice of a mediabunny sample a reader needs, so it can be tested without a decoder
export interface Frame {
  readonly timestamp: number;
  close(): void;
}
export interface FrameSource<F extends Frame> {
  samples(from: number): AsyncGenerator<F, void, unknown>;
  // time of the last key frame at or before `t`
  keyBefore(t: number): Promise<number | null>;
}

const EPS = 1e-4;
// further ahead than this, look for a key frame to jump to instead of decoding everything between
const JUMP = 0.5;

let open = 0;
// decoded frames held right now, for tests: it must stay flat however long playback runs
export const openFrames = () => open;

// walks one source forwards, holding the frame on show and the one after it
export class FrameReader<F extends Frame> {
  private it: AsyncGenerator<F, void, unknown> | null = null;
  private current: F | null = null;
  private next: F | null = null;
  private want = 0;
  // the current frame covers everything back to here, even before its own time
  private from = 0;
  private noKeyBefore = 0;
  private running: Promise<void> | null = null;
  private closed = false;
  error: unknown = null;

  constructor(
    private source: FrameSource<F>,
    private onFrame: () => void = () => {},
  ) {}

  // asks for the frame at `t` and returns the best one decoded so far
  peek(t: number) {
    this.request(t);
    return this.current;
  }

  // waits for the frame at `t`; a newer request wins if one arrives meanwhile
  async at(t: number) {
    this.request(t);
    while (this.running) await this.running;
    return this.current;
  }

  // true once the frame on show is the right one for `t`
  ready(t: number) {
    return !!this.current && !this.behind(t) && !(this.next && this.next.timestamp <= t + EPS);
  }

  close() {
    this.closed = true;
    void this.it?.return();
    this.it = null;
    this.drop();
  }

  private request(t: number) {
    this.want = t;
    if (!this.closed && !this.error && !this.ready(t)) this.running ??= this.run();
  }

  private behind(t: number) {
    return !this.it || !this.current || t < Math.min(this.current.timestamp, this.from) - EPS;
  }

  private async run() {
    try {
      while (!this.closed && !this.error && !this.ready(this.want)) {
        const t = this.want;
        if (this.behind(t) || (await this.worthJumping(t))) await this.seek(t);
        else if (this.next) {
          const old = this.current;
          this.current = this.next;
          this.next = null;
          release(old);
          this.next = await this.pull(this.it!);
          this.onFrame();
        }
      }
    } catch (e) {
      this.error = e;
    }
    this.running = null;
  }

  // jumping helps only when a key frame lies between here and there
  private async worthJumping(t: number) {
    const head = this.next?.timestamp ?? Number.POSITIVE_INFINITY;
    if (t - head < JUMP || t < this.noKeyBefore) return false;
    const key = await this.source.keyBefore(t);
    if (key !== null && key > head + EPS) return true;
    this.noKeyBefore = t + JUMP;
    return false;
  }

  private async seek(t: number) {
    void this.it?.return();
    this.noKeyBefore = 0;
    const it = this.source.samples(t);
    this.it = it;
    const first = await this.pull(it);
    const second = first && (await this.pull(it));
    if (this.closed) {
      release(first);
      release(second);
      return;
    }
    this.from = t;
    if (!first) {
      // nothing there: keep what is on show rather than ask again
      release(this.next);
      this.next = null;
      if (!this.current) this.error = new Error("The file has no frames to show");
      return;
    }
    // the old frame stays on show until the new one is here
    this.drop();
    this.current = first;
    this.next = second;
    this.onFrame();
  }

  private async pull(it: AsyncGenerator<F, void, unknown>) {
    const r = await it.next();
    if (r.done) return null;
    open++;
    if (this.closed) {
      release(r.value);
      return null;
    }
    return r.value;
  }

  private drop() {
    release(this.current);
    release(this.next);
    this.current = null;
    this.next = null;
  }
}

function release(f: Frame | null) {
  if (!f) return;
  open--;
  f.close();
}
