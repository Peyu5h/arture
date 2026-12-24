import type { MediaPool } from "../media/pool";
import { type Cut, lengthOf } from "../model/schema";
import { Scene } from "./scene";
import { Speaker } from "./speaker";

export interface PlayerState {
  playing: boolean;
  loop: boolean;
}

// plays a cut: the audio clock says what time it is and the picture follows it
export class Player {
  private scene: Scene;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private speaker: Speaker;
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
  private state: PlayerState = { playing: false, loop: false };
  private stateListeners = new Set<() => void>();
  private frameListeners = new Set<(frame: number) => void>();
  readonly stats = { drawn: 0 };

  constructor(
    private cut: () => Cut,
    media: MediaPool,
  ) {
    this.speaker = new Speaker(cut, media);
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
    return lengthOf(this.cut());
  }

  get frame() {
    return Math.floor(this.position + 1e-6);
  }

  // the frame to show while stopped; past the last one there is nothing, so that one stays up
  private get view() {
    return Math.min(this.looking ?? this.pos, Math.max(0, this.end - 1));
  }

  private get position() {
    return Math.max(this.pos, this.speaker.frame ?? 0);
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
    await this.speaker.resume();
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
    else this.speaker.changed();
  }

  // files were replaced, so nothing decoded from the old ones can be kept
  reset() {
    this.scene.close();
    this.speaker.reset();
    this.refresh();
  }

  // gets the first pictures and sound ready, then starts the clock
  private async start() {
    const run = ++this.run;
    const [begin] = await Promise.all([
      this.speaker.ready(this.pos),
      this.scene.ready(this.cut(), this.pos),
    ]);
    if (run !== this.run) return;
    begin();
    const tick = () => {
      if (run !== this.run) return;
      this.raf = requestAnimationFrame(tick);
      this.tick();
    };
    tick();
  }

  private stop() {
    this.run++;
    cancelAnimationFrame(this.raf);
    this.speaker.stop();
  }

  private tick() {
    const f = this.frame;
    if (f >= this.end) {
      if (this.state.loop) this.seek(0);
      else this.pause();
      return;
    }
    this.scene.prepare(this.cut(), f, this.cut().project.fps);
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

  destroy() {
    this.stop();
    this.set({ playing: false });
    this.canvas = this.ctx = null;
    this.reset();
    this.speaker.close();
  }
}
