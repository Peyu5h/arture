import { mix, type Segment, segments } from "../media/mix";
import { PcmReader, RATE, type Stereo } from "../media/pcm";
import type { MediaPool } from "../media/pool";
import { type Cut, endOf } from "../model/schema";
import { Scene } from "./scene";

const CHUNK = RATE / 5;
// sound mixed ahead of the clock, in seconds; long enough to ride out a busy main thread
const AHEAD = 1.2;
const LEAD = 0.06;

export interface PlayerState {
  playing: boolean;
  loop: boolean;
}

// plays a cut: the audio clock says what time it is and the picture follows it
export class Player {
  private scene: Scene;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private audio: AudioContext | null = null;
  private bus: GainNode | null = null;
  // audio clock time of timeline frame 0; null while stopped or getting ready
  private zero: number | null = null;
  private pos = 0;
  // a frame shown in place of the playhead's, while an edge is dragged
  private looking: number | null = null;
  private shown = -1;
  private stale = true;
  private settling = false;
  // counts requests to redraw, so one that arrives while waiting is not lost
  private asked = 0;
  private run = 0;
  private raf = 0;
  private timer = 0;
  private remixing = 0;
  private voices = new Map<string, PcmReader>();
  private heard: Segment[] = [];
  private next = 0;
  private mixing = false;
  private state: PlayerState = { playing: false, loop: false };
  private stateListeners = new Set<() => void>();
  private frameListeners = new Set<(frame: number) => void>();
  readonly stats = { drawn: 0 };

  constructor(
    private cut: () => Cut,
    private media: MediaPool,
  ) {
    this.scene = new Scene(media, () => {
      this.stale = true;
      // while stopped, each picture goes up as it arrives, so scrubbing keeps moving
      if (this.settling && !this.state.playing) this.draw(this.view);
    });
  }

  getState = () => this.state;
  subscribe = (l: () => void) => {
    this.stateListeners.add(l);
    return () => {
      this.stateListeners.delete(l);
    };
  };

  // runs on every tick with the exact position, for the playhead and the clock
  onFrame = (l: (frame: number) => void) => {
    this.frameListeners.add(l);
    return () => {
      this.frameListeners.delete(l);
    };
  };

  attach(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.refresh();
  }

  resize(w: number, h: number) {
    if (!this.canvas || (this.canvas.width === w && this.canvas.height === h)) return;
    this.canvas.width = w;
    this.canvas.height = h;
    // resizing clears the canvas, so what is decoded goes straight back on
    this.draw(this.state.playing ? this.frame : this.view);
    this.refresh();
  }

  get end() {
    let end = 0;
    for (const t of this.cut().tracks) for (const c of t.clips) end = Math.max(end, endOf(c));
    return end;
  }

  get frame() {
    return Math.floor(this.position + 1e-6);
  }

  // the frame to show while stopped; past the last one there is nothing, so that one stays up
  private get view() {
    return Math.min(this.looking ?? this.pos, Math.max(0, this.end - 1));
  }

  private get fps() {
    return this.cut().project.fps;
  }

  private get position() {
    if (this.zero === null || !this.audio) return this.pos;
    // what is leaving the speakers now, not what was handed to them
    const t = this.audio.currentTime - (this.audio.outputLatency || 0) - this.zero;
    return Math.max(this.pos, t * this.fps);
  }

  toggle() {
    if (this.state.playing) this.pause();
    else void this.play();
  }

  setLoop(loop: boolean) {
    this.set({ loop });
  }

  async play() {
    if (this.state.playing || !this.end) return;
    if (this.pos >= this.end - 1) this.pos = 0;
    this.set({ playing: true });
    this.audio ??= new AudioContext({ sampleRate: RATE, latencyHint: "interactive" });
    await this.audio.resume();
    if (this.state.playing) await this.start();
  }

  pause() {
    if (!this.state.playing) return;
    const at = this.frame;
    this.stop();
    this.pos = Math.min(at, this.end);
    this.set({ playing: false });
    this.tell();
    this.refresh();
  }

  seek(frame: number) {
    const to = Math.max(0, Math.min(Math.round(frame), this.end));
    if (this.state.playing) this.stop();
    this.pos = to;
    this.tell();
    if (this.state.playing) void this.start();
    else this.refresh();
  }

  look(frame: number | null) {
    if (this.looking === frame) return;
    this.looking = frame;
    this.refresh();
  }

  step(by: number) {
    this.pause();
    this.seek(this.pos + by);
  }

  // the cut or its media changed
  refresh() {
    this.stale = true;
    this.asked++;
    if (!this.state.playing) void this.settle();
    else if (this.zero !== null) {
      // a dragged slider sends many of these
      clearTimeout(this.remixing);
      this.remixing = window.setTimeout(() => this.remix(), 80);
    }
  }

  // files were replaced, so nothing decoded from the old ones can be kept
  reset() {
    this.scene.close();
    for (const r of this.voices.values()) r.close();
    this.voices.clear();
    this.refresh();
  }

  // gets the first pictures and sound ready, then starts the clock
  private async start() {
    const run = ++this.run;
    const audio = this.audio!;
    this.next = Math.round((this.pos * RATE) / this.fps);
    this.heard = segments(this.cut());
    const [, first] = await Promise.all([this.scene.ready(this.cut(), this.pos), this.chunk()]);
    if (run !== this.run) return;
    this.zero = audio.currentTime + LEAD - this.pos / this.fps;
    this.openBus(audio.currentTime);
    this.schedule(first, this.next);
    this.next += CHUNK;
    void this.fill(run);
    this.timer = window.setInterval(() => void this.fill(run), 150);
    const tick = () => {
      if (run !== this.run) return;
      this.raf = requestAnimationFrame(tick);
      this.tick();
    };
    tick();
  }

  private stop() {
    this.run++;
    this.zero = null;
    cancelAnimationFrame(this.raf);
    clearInterval(this.timer);
    this.closeBus(this.audio?.currentTime ?? 0);
  }

  private tick() {
    const f = this.frame;
    if (f >= this.end) {
      if (this.state.loop) this.seek(0);
      else this.pause();
      return;
    }
    this.scene.prepare(this.cut(), f, this.fps);
    if (f !== this.shown || this.stale) this.draw(f);
    this.tell();
  }

  private draw(frame: number) {
    if (!this.ctx) return;
    this.stale = false;
    this.shown = frame;
    this.stats.drawn++;
    this.scene.draw(this.ctx, this.cut(), frame);
  }

  // stopped: wait for the exact picture, then draw; the newest position wins
  private async settle() {
    if (this.settling) return;
    this.settling = true;
    while (!this.state.playing && this.ctx) {
      const f = this.view;
      const { asked } = this;
      await this.scene.ready(this.cut(), f);
      if (this.state.playing) break;
      this.draw(f);
      if (asked === this.asked) break;
    }
    this.settling = false;
  }

  private tell() {
    const at = this.position;
    for (const l of this.frameListeners) l(at);
  }

  private set(patch: Partial<PlayerState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.stateListeners) l();
  }

  // a clip whose file is missing is silent, it does not stop the rest
  private chunk() {
    const silence = (n: number): Stereo => [new Float32Array(n), new Float32Array(n)];
    return this.heard.length
      ? mix(this.heard, this.next, CHUNK, (s, from, n) =>
          this.voice(s)
            .read(from, n)
            .catch(() => silence(n)),
        )
      : null;
  }

  private voice(s: Segment) {
    let r = this.voices.get(s.key);
    if (!r) {
      r = new PcmReader(this.media.sound(s.asset), s.speed);
      this.voices.set(s.key, r);
    }
    return r;
  }

  private async fill(run: number) {
    if (this.mixing) return;
    this.mixing = true;
    const { audio } = this;
    try {
      while (run === this.run && audio && this.zero !== null) {
        const end = (this.end / this.fps) * RATE;
        if (this.next >= end || this.zero + this.next / RATE > audio.currentTime + AHEAD) break;
        const at = this.next;
        const list = this.heard;
        const sound = await this.chunk();
        // the cut changed or playback moved while this was mixing
        if (run !== this.run) break;
        if (list !== this.heard || at !== this.next) continue;
        this.schedule(sound, at);
        this.next += CHUNK;
      }
      for (const [key, r] of this.voices) {
        const s = this.heard.find((h) => h.key === key);
        if (s && s.end > this.next) continue;
        r.close();
        this.voices.delete(key);
      }
    } finally {
      this.mixing = false;
    }
  }

  private schedule(sound: Stereo | null, at: number) {
    if (!sound || !this.audio || !this.bus || this.zero === null) return;
    const buffer = this.audio.createBuffer(2, sound[0].length, RATE);
    sound.forEach((ch, i) => {
      buffer.copyToChannel(ch as Float32Array<ArrayBuffer>, i);
    });
    const node = this.audio.createBufferSource();
    node.buffer = buffer;
    node.connect(this.bus);
    const when = this.zero + at / RATE;
    const late = this.audio.currentTime - when;
    if (late <= 0) node.start(when);
    else if (late < buffer.duration) node.start(0, late);
  }

  // an edit while playing swaps the sound a moment ahead and leaves the clock alone
  private remix() {
    const { audio } = this;
    if (!audio || this.zero === null) return;
    const from = audio.currentTime + 0.15;
    this.heard = segments(this.cut());
    this.next = Math.max(0, Math.round((from - this.zero) * RATE));
    this.closeBus(from);
    this.openBus(from);
    void this.fill(this.run);
  }

  private openBus(from: number) {
    this.bus = this.audio!.createGain();
    this.bus.gain.setValueAtTime(0, 0);
    this.bus.gain.setValueAtTime(1, from);
    this.bus.connect(this.audio!.destination);
  }

  private closeBus(at: number) {
    const { bus } = this;
    this.bus = null;
    if (!bus) return;
    bus.gain.setValueAtTime(1, at);
    bus.gain.linearRampToValueAtTime(0, at + 0.01);
    setTimeout(() => bus.disconnect(), Math.max(0, at - this.audio!.currentTime + 0.1) * 1000);
  }

  destroy() {
    this.stop();
    this.set({ playing: false });
    this.canvas = this.ctx = null;
    this.reset();
    void this.audio?.close();
  }
}
