import { mix, type Segment, segments } from "../media/mix";
import { PcmReader, RATE, type Stereo } from "../media/pcm";
import type { MediaPool } from "../media/pool";
import { type Cut, lengthOf } from "../model/schema";

const CHUNK = RATE / 5;
// sound mixed ahead of the clock, in seconds; long enough to ride out a busy main thread
const AHEAD = 1.2;
const LEAD = 0.06;

// plays the sound of a cut a little ahead of time, and is the clock the picture follows
export class Speaker {
  private audio: AudioContext | null = null;
  private bus: GainNode | null = null;
  // audio clock time of timeline frame 0; null while stopped or getting ready
  private zero: number | null = null;
  private voices = new Map<string, PcmReader>();
  private heard: Segment[] = [];
  private next = 0;
  private mixing = false;
  private run = 0;
  private timer = 0;
  private remixing = 0;
  // still the clock, but not heard
  quiet = false;

  constructor(
    private cut: () => Cut,
    private media: MediaPool,
  ) {}

  private get fps() {
    return this.cut().project.fps;
  }

  // the frame being heard now, which may be before the one asked for; null while silent
  get frame() {
    if (this.zero === null || !this.audio) return null;
    // what is leaving the speakers now, not what was handed to them
    return (this.audio.currentTime - (this.audio.outputLatency || 0) - this.zero) * this.fps;
  }

  resume() {
    this.audio ??= new AudioContext({ sampleRate: RATE, latencyHint: "interactive" });
    return this.audio.resume();
  }

  // mixes the first moment from a frame on; what it answers with starts the clock
  async ready(from: number) {
    const run = ++this.run;
    this.next = Math.round((from * RATE) / this.fps);
    this.heard = segments(this.cut());
    const first = await this.chunk();
    return () => {
      const audio = this.audio!;
      this.zero = audio.currentTime + LEAD - from / this.fps;
      this.openBus(audio.currentTime);
      this.schedule(first, this.next);
      this.next += CHUNK;
      void this.fill(run);
      this.timer = window.setInterval(() => void this.fill(run), 150);
    };
  }

  stop() {
    this.run++;
    this.zero = null;
    clearInterval(this.timer);
    this.closeBus(this.audio?.currentTime ?? 0);
  }

  // the edit changed; a dragged slider sends many of these
  changed() {
    clearTimeout(this.remixing);
    this.remixing = window.setTimeout(() => this.remix(), 80);
  }

  reset() {
    for (const r of this.voices.values()) r.close();
    this.voices.clear();
  }

  close() {
    void this.audio?.close();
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
        const end = (lengthOf(this.cut()) / this.fps) * RATE;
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
    this.bus.gain.setValueAtTime(this.quiet ? 0 : 1, from);
    this.bus.connect(this.audio!.destination);
  }

  private closeBus(at: number) {
    const { bus } = this;
    this.bus = null;
    if (!bus) return;
    bus.gain.setValueAtTime(this.quiet ? 0 : 1, at);
    bus.gain.linearRampToValueAtTime(0, at + 0.01);
    setTimeout(() => bus.disconnect(), Math.max(0, at - this.audio!.currentTime + 0.1) * 1000);
  }
}
