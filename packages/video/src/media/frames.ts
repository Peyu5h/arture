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
  // the first frame after a jump covers everything back to here, even before its own time
  private from = 0;
  private noKeyBefore = 0;
  // time between the last two frames, to tell a late frame from one that simply lasts
  private step = 0.04;
  private running: Promise<void> | null = null;
  private closed = false;
  // the source has no more frames after the ones held
  private done = false;
  error: unknown = null;

  constructor(
    private source: FrameSource<F>,
    private onFrame: () => void = () => {},
  ) {}

  // asks for the frame at `t` and returns the best one decoded so far
  peek(t: number) {
    // the next frame is usually here already, so it goes up at once
    if (this.next && !this.running && !this.behind(t) && this.next.timestamp <= t + EPS)
      this.advance();
    this.request(t);
    return this.current;
  }

  // true when what is on show should have been replaced by now
  late(t: number) {
    return !this.current || t > this.current.timestamp + this.step * 1.5 + EPS;
  }

  // waits for the frame at `t`; a newer request wins if one arrives meanwhile
  async at(t: number) {
    this.request(t);
    while (this.running) await this.running;
    return this.current;
  }

  // true once the frame on show is the right one for `t`
  ready(t: number) {
    if (!this.current || this.behind(t)) return false;
    return this.next ? this.next.timestamp > t + EPS : this.done;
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
        const jump = this.behind(t) || (await this.worthJumping(t));
        // a decoder started after close() would never be stopped
        if (this.closed) break;
        if (jump) await this.seek(t);
        else if (this.next) {
          this.advance();
          this.onFrame();
        } else this.next = await this.pull(this.it!);
      }
    } catch (e) {
      this.error = e;
    }
    this.running = null;
  }

  private advance() {
    const old = this.current;
    this.current = this.next;
    this.next = null;
    this.from = Number.POSITIVE_INFINITY;
    if (old && this.current) this.step = this.current.timestamp - old.timestamp;
    release(old);
  }

  // jumping helps only when a key frame lies between here and there
  private async worthJumping(t: number) {
    const head = (this.next ?? this.current)?.timestamp ?? Number.POSITIVE_INFINITY;
    if (t - head < JUMP || t < this.noKeyBefore) return false;
    const key = await this.source.keyBefore(t);
    if (key !== null && key > head + EPS) return true;
    this.noKeyBefore = t + JUMP;
    return false;
  }

  private async seek(t: number) {
    void this.it?.return();
    this.done = false;
    this.noKeyBefore = 0;
    const it = this.source.samples(t);
    this.it = it;
    const first = await this.pull(it);
    if (this.closed) return;
    this.from = t;
    // the old frame stays on show until the new one is here
    release(this.next);
    this.next = null;
    if (first) {
      release(this.current);
      this.current = first;
      this.onFrame();
    } else if (!this.current) this.error = new Error("The file has no frames to show");
  }

  private async pull(it: AsyncGenerator<F, void, unknown>) {
    const r = await it.next();
    if (r.done) {
      this.done = true;
      return null;
    }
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
