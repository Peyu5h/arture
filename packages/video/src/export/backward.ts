import {
  AudioSample,
  AudioSampleSource,
  type InputVideoTrack,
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
import { AUDIO_BITRATE, type ExportSize, even, pickCodecs, videoBitrate } from "./encode";
import { planar } from "./sound";

// seconds of the source
interface Part {
  from: number;
  to: number;
}
export interface BackwardJob extends Part {
  blob: Blob;
  target: Target;
  onProgress: (done: number, total: number) => void;
  signal: AbortSignal;
}
type Result = { ok: true } | { ok: false; error: string };

// decoded pictures held at once, in bytes; a stretch is decoded forwards and written backwards
const HOLD = 160e6;
const MOST_SIDE = 2560;
// seconds of sound written at a time
const SOUND = 2;
// a decoder needs a little before the place that is wanted to get its sound right
const LEAD = RATE / 10;

// writes a part of a file back to front, sound and all, as a file of its own. browsers only play
// forwards, so this is what makes a clip run backwards as smoothly as any other
export async function writeBackward(job: BackwardJob): Promise<Result> {
  const { from, to, signal, onProgress } = job;
  const pool = new MediaPool(async () => job.blob);
  const output = new Output({ format: new Mp4OutputFormat(), target: job.target });
  const reader = new PcmReader(pool.sound("a"));
  try {
    const track = await pool.videoTrack("a").catch(() => null);
    const { size, fps } = track ? await shapeOf(track) : { size: { w: 2, h: 2 }, fps: 30 };
    const codecs = await pickCodecs(size, fps);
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
        quality: new Quality({ bitrate: videoBitrate(size, fps) * 1.6 }),
        keyFrameInterval: 0.5,
      });
    const audio =
      codecs.audio && (await pool.hasSound("a"))
        ? new AudioSampleSource({
            codec: codecs.audio,
            quality: new Quality({ bitrate: AUDIO_BITRATE }),
          })
        : null;
    if (video) output.addVideoTrack(video);
    if (audio) output.addAudioTrack(audio);
    await output.start();

    const sound = audio ? turnedSound(audio, reader, job) : async () => {};
    if (track && video)
      for await (const { sample, at, reached } of turnedPictures(track, size, fps, job)) {
        // both are written side by side, or one of them would be held in memory
        await sound(at + SOUND);
        await video.add(sample);
        sample.close();
        onProgress(reached, to - from);
      }
    else
      for (let at = SOUND; at < to - from; at += SOUND) {
        signal.throwIfAborted();
        await sound(at);
        onProgress(at, to - from);
      }
    await sound(to - from);
    await output.finalize();
    return { ok: true };
  } catch (e) {
    await output.cancel().catch(() => {});
    if (signal.aborted) return { ok: false, error: "Cancelled" };
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  } finally {
    reader.close();
    pool.close();
  }
}

async function shapeOf(track: InputVideoTrack) {
  const [w, h] = [await track.getDisplayWidth(), await track.getDisplayHeight()];
  const k = Math.min(1, MOST_SIDE / Math.max(w, h));
  const { averagePacketRate } = await track.computePacketStats(120);
  return { size: { w: even(w * k), h: even(h * k) }, fps: Math.min(60, averagePacketRate || 30) };
}

// writes the sound from the last on, up to a moment of the new file
function turnedSound(audio: AudioSampleSource, reader: PcmReader, { from, to }: Part) {
  const total = Math.round((to - from) * RATE);
  let said = 0;
  return async (until: number) => {
    while (said < total && said < until * RATE) {
      const count = Math.min(SOUND * RATE, total - said);
      const start = Math.round(to * RATE) - said - count;
      const lead = Math.min(LEAD, start);
      const [l, r] = await reader.read(start - lead, count + lead);
      const sample = new AudioSample({
        data: planar([l.subarray(lead).reverse(), r.subarray(lead).reverse()]),
        format: "f32-planar",
        numberOfChannels: 2,
        sampleRate: RATE,
        timestamp: said / RATE,
      });
      await audio.add(sample);
      sample.close();
      said += count;
    }
  };
}

// the pictures from the last on, with how far into the part it has got
async function* turnedPictures(
  track: InputVideoTrack,
  { w, h }: ExportSize,
  fps: number,
  { from, to, signal }: Part & { signal: AbortSignal },
) {
  const sink = new VideoSampleSink(track);
  const held: { canvas: OffscreenCanvas; at: number; until: number }[] = [];
  const step = Math.max(6, Math.floor(HOLD / (w * h * 4))) / fps;
  for (let end = to; end > from; end -= step) {
    const start = Math.max(from, end - step);
    let n = 0;
    for await (const s of sink.samples(start, end)) {
      const { timestamp, duration } = s;
      // one that began before this stretch is written with the stretch it began in
      if (!signal.aborted && (timestamp >= start - 1e-4 || start === from)) {
        held[n] ??= { canvas: new OffscreenCanvas(w, h), at: 0, until: 0 };
        const one = held[n++]!;
        s.draw(one.canvas.getContext("2d", { alpha: false })!, 0, 0, w, h);
        one.at = Math.max(from, timestamp);
        one.until = Math.min(to, timestamp + (duration || 1 / fps));
      }
      s.close();
      signal.throwIfAborted();
    }
    for (const { canvas, at, until } of held.slice(0, n).reverse()) {
      const sample = new VideoSample(canvas, {
        timestamp: to - until,
        duration: Math.max(1e-3, until - at),
      });
      yield { sample, at: to - until, reached: to - at };
    }
  }
}
