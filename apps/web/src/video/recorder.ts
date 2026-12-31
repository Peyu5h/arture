import { read } from "./add-media";
import { put } from "./panel/put";
import type { Session } from "./session";

export type Take =
  | { at: "idle"; error?: string }
  | { at: "asking" }
  | { at: "counting"; left: number }
  | { at: "recording"; since: number }
  | { at: "saving" };

const COUNT = 3;
const KINDS = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
const hangUp = (stream: MediaStream) => {
  for (const t of stream.getTracks()) t.stop();
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const WHY: Record<string, string> = {
  NotAllowedError: "The microphone is blocked. Allow it for this site in the address bar.",
  NotFoundError: "No microphone was found. Plug one in and try again.",
  NotReadableError: "Another program is using the microphone.",
};

// what was said before the picture moved is left out, unless that is all there is
export function heard(seconds: number, ahead: number, fps: number) {
  const whole = Math.floor(seconds * fps);
  const late = Math.round(ahead * fps);
  const from = late < whole ? late : 0;
  return { from, dur: whole - from };
}

// records a voice from the playhead on while the video plays, and puts it where it was spoken
export class Recorder {
  private take: Take = { at: "idle" };
  private listeners = new Set<() => void>();
  private stream: MediaStream | null = null;
  private media: MediaRecorder | null = null;
  private meter: {
    audio: AudioContext;
    node: AnalyserNode;
    wave: Float32Array<ArrayBuffer>;
  } | null = null;
  private run = 0;

  constructor(private session: Session) {}

  get = () => this.take;
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };
  private set(take: Take) {
    this.take = take;
    for (const l of this.listeners) l();
  }

  // how loud it is right now, 0 to 1
  level() {
    if (!this.meter) return 0;
    const { node, wave } = this.meter;
    node.getFloatTimeDomainData(wave);
    return Math.min(1, wave.reduce((most, v) => Math.max(most, Math.abs(v)), 0) * 1.4);
  }

  async start(aloud: boolean) {
    if (this.take.at !== "idle") return;
    const run = ++this.run;
    const { player } = this.session;
    player.pause();
    this.set({ at: "asking" });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: aloud, noiseSuppression: true, autoGainControl: true },
      });
      // given up while the browser was asking, and maybe begun again since
      if (run !== this.run) return hangUp(stream);
      this.stream = stream;
      this.listen(stream);
      for (let left = COUNT; left; left--) {
        this.set({ at: "counting", left });
        await wait(1000);
        if (run !== this.run) return;
      }
      await this.record(stream, aloud);
    } catch (e) {
      if (run !== this.run) return;
      this.letGo();
      const name = e instanceof Error ? e.name : "";
      this.set({ at: "idle", error: WHY[name] ?? "The microphone could not be used." });
    }
  }

  private async record(stream: MediaStream, aloud: boolean) {
    const { player, tl } = this.session;
    const type = KINDS.find((k) => MediaRecorder.isTypeSupported(k));
    const media = new MediaRecorder(stream, { ...(type && { mimeType: type }) });
    const parts: Blob[] = [];
    this.media = media;
    const start = player.frame;
    let began = 0;
    // from the first sound of the recording to the first picture that moves
    let ahead = 0;
    media.ondataavailable = (e) => parts.push(e.data);
    media.onstop = () => {
      off();
      this.letGo();
      player.pause();
      player.setQuiet(false);
      void this.save(new Blob(parts, { type: media.mimeType }), start, ahead);
    };
    const off = player.onFrame((f) => {
      if (!ahead && f > start) ahead = (performance.now() - began) / 1000;
    });
    await new Promise((ready) => {
      media.onstart = ready;
      media.start();
    });
    began = performance.now();
    this.set({ at: "recording", since: began });
    player.setQuiet(!aloud);
    if (start < tl.store.end) await player.play();
  }

  // ends a recording and keeps it, or gives up before it began
  stop() {
    this.run++;
    if (this.media?.state === "recording") {
      this.set({ at: "saving" });
      this.media.stop();
      return;
    }
    if (this.take.at === "saving") return;
    this.letGo();
    this.set({ at: "idle" });
  }

  private async save(blob: Blob, start: number, ahead: number) {
    const ok = await this.lay(blob, start, ahead).catch(() => false);
    this.set({ at: "idle", ...(!ok && { error: "Nothing was recorded." }) });
  }

  private async lay(blob: Blob, start: number, ahead: number) {
    const { session } = this;
    const { store } = session.tl;
    const { fps } = store.project;
    const kind = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    const many = store.assets().filter((a) => /^Voice \d+\./.test(a.name)).length;
    const got = await read(
      session,
      new File([blob], `Voice ${many + 1}.${kind}`, { type: blob.type }),
    );
    if (!got.ok) return false;
    const { from, dur } = heard(got.asset.seconds, ahead, fps);
    if (dur < 1) return false;
    const made = put(session, "Record a voice", [
      ...got.ops,
      {
        op: "add",
        as: "tmp_voice",
        type: "audio",
        start,
        dur,
        props: { asset: got.asset.id, in: from },
      },
    ]);
    return made.length > 0;
  }

  private listen(stream: MediaStream) {
    const audio = new AudioContext();
    const node = audio.createAnalyser();
    node.fftSize = 1024;
    audio.createMediaStreamSource(stream).connect(node);
    this.meter = { audio, node, wave: new Float32Array(node.fftSize) };
  }
  private letGo() {
    if (this.stream) hangUp(this.stream);
    void this.meter?.audio.close();
    this.stream = this.media = this.meter = null;
  }
}
