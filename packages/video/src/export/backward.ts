import {
  AudioSample,
  AudioSampleSource,
  Mp4OutputFormat,
  Output,
  Quality,
  type Target,
  VideoSample,
  VideoSampleSink,
  VideoSampleSource,
} from "mediabunny";
import { PcmReader, RATE } from "../media/pcm";
import { MediaPool } from "../media/pool";
import { AUDIO_BITRATE, even, pickCodecs, videoBitrate } from "./encode";
import { planar } from "./sound";

export interface BackwardJob {
  blob: Blob;
  // seconds of the source
  from: number;
  to: number;
  target: Target;
  onProgress: (done: number, total: number) => void;
  signal: AbortSignal;
}
type Result = { ok: true } | { ok: false; error: string };

// decoded pictures held at once, in bytes; a stretch is decoded forwards and written backwards
const HOLD = 160e6;
const MOST_SIDE = 2560;
const SOUND = 2;
// a decoder needs a little before the place that is wanted to get its sound right
const LEAD = RATE / 10;

// writes a part of a file back to front, sound and all, as a file of its own. browsers only play
// forwards, so this is what makes a clip run backwards as smoothly as any other
export async function writeBackward(job: BackwardJob): Promise<Result> {
  const { from, to, signal, onProgress } = job;
  const pool = new MediaPool(async () => job.blob);
  const output = new Output({ format: new Mp4OutputFormat(), target: job.target });
  const sound = new PcmReader(pool.sound("a"));
  try {
    const track = await pool.videoTrack("a").catch(() => null);
    const own = track
      ? { w: await track.getDisplayWidth(), h: await track.getDisplayHeight() }
      : { w: 640, h: 360 };
    const k = Math.min(1, MOST_SIDE / Math.max(own.w, own.h));
    const size = { w: even(own.w * k), h: even(own.h * k) };
    const fps = track ? (await track.computePacketStats(120)).averagePacketRate || 30 : 30;
    const codecs = await pickCodecs(size, Math.min(60, fps));
    const heard = codecs.audio && (await pool.hasSound("a"));
    if (track && !codecs.video)
      return {
        ok: false,
        error: "This browser cannot encode video. Try a current Chrome or Edge.",
      };
    const video =
      track &&
      new VideoSampleSource({
        codec: codecs.video!,
        // it is encoded once more in the end, so it is kept well above what that needs
        quality: new Quality({ bitrate: videoBitrate(size, Math.min(60, fps)) * 1.6 }),
        keyFrameInterval: 0.5,
      });
    if (video) output.addVideoTrack(video);
    const audio =
      heard &&
      new AudioSampleSource({
        codec: codecs.audio!,
        quality: new Quality({ bitrate: AUDIO_BITRATE }),
      });
    if (audio) output.addAudioTrack(audio);
    await output.start();

    const total = Math.round((to - from) * RATE);
    let said = 0;
    // sound up to a moment of the new file
    const addSound = async (until: number) => {
      while (audio && said < total && said < until * RATE) {
        const count = Math.min(SOUND * RATE, total - said);
        const start = Math.round(to * RATE) - said - count;
        const lead = Math.min(LEAD, start);
        const [l, r] = await sound.read(start - lead, count + lead);
        const sample = new AudioSample({
          data: planar([l.subarray(lead).reverse(), r.subarray(lead).reverse()]),
          ...{ format: "f32-planar", numberOfChannels: 2, sampleRate: RATE },
          timestamp: said / RATE,
        });
        await audio.add(sample);
        sample.close();
        said += count;
      }
    };

    const held: { canvas: OffscreenCanvas; at: number; until: number }[] = [];
    const step = Math.max(6, Math.floor(HOLD / (size.w * size.h * 4))) / fps;
    const sink = track && new VideoSampleSink(track);
    for (let end = to; end > from; end -= step) {
      const start = Math.max(from, end - step);
      let n = 0;
      for await (const s of sink ? sink.samples(start, end) : []) {
        if (signal.aborted) {
          s.close();
          throw signal.reason;
        }
        const { timestamp, duration } = s;
        // one that began before this stretch is written with the stretch it began in
        if (timestamp < start - 1e-4 && start > from) {
          s.close();
          continue;
        }
        held[n] ??= { canvas: new OffscreenCanvas(size.w, size.h), at: 0, until: 0 };
        const one = held[n++]!;
        const ctx = one.canvas.getContext("2d", { alpha: false })!;
        s.draw(ctx, 0, 0, size.w, size.h);
        one.at = Math.max(from, timestamp);
        one.until = Math.min(to, timestamp + (duration || 1 / fps));
        s.close();
      }
      for (const one of held.slice(0, n).reverse()) {
        const at = to - one.until;
        await addSound(at + SOUND);
        const sample = new VideoSample(one.canvas, {
          timestamp: at,
          duration: Math.max(1e-3, one.until - one.at),
        });
        await video!.add(sample);
        sample.close();
      }
      if (!sink) await addSound(to - start);
      if (signal.aborted) throw signal.reason;
      onProgress(to - start, to - from);
    }
    await addSound(to - from);
    await output.finalize();
    return { ok: true };
  } catch (e) {
    await output.cancel().catch(() => {});
    if (signal.aborted) return { ok: false, error: "Cancelled" };
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  } finally {
    sound.close();
    pool.close();
  }
}
