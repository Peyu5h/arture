import { AudioSample, Conversion, Mp4OutputFormat, Output, Quality, type Target } from "mediabunny";
import { Cleaner, Noise } from "../media/clean";
import { openInput } from "../media/input";
import { PcmReader, RATE, type Stereo } from "../media/pcm";
import { MediaPool } from "../media/pool";
import { AUDIO_BITRATE } from "./encode";
import { planar } from "./sound";

interface CleanJob {
  blob: Blob;
  // seconds of the file
  seconds: number;
  target: Target;
  onProgress: (done: number, total: number) => void;
  signal: AbortSignal;
}

// how much is listened to for the noise, two seconds at a time from all over the file
const [LISTEN, EACH] = [60, 2];
async function noiseOf(blob: Blob, seconds: number, signal: AbortSignal) {
  const pool = new MediaPool(async () => blob);
  const reader = new PcmReader(pool.sound("a"));
  const noise = new Noise();
  try {
    const step = Math.max(EACH, seconds / (LISTEN / EACH));
    for (let at = 0; at < seconds; at += step) {
      signal.throwIfAborted();
      const count = Math.floor(Math.min(EACH, seconds - at) * RATE);
      noise.listen(await reader.read(Math.round(at * RATE), count));
    }
    return noise.profile();
  } finally {
    reader.close();
    pool.close();
  }
}

// a copy of a file with the steady noise taken out of its sound. pictures are taken over as they
// are, so nothing is lost and it is quick
export async function writeClean({ blob, seconds, target, onProgress, signal }: CleanJob) {
  const fail = (error: string) => ({ ok: false as const, error });
  const input = openInput(blob);
  try {
    const cleaner = new Cleaner(await noiseOf(blob, seconds, signal));
    let said = -1;
    const conversion = await Conversion.init({
      input,
      output: new Output({ format: new Mp4OutputFormat(), target }),
      showWarnings: false,
      audio: {
        numberOfChannels: 2,
        sampleRate: RATE,
        forceTranscode: true,
        quality: new Quality({ bitrate: AUDIO_BITRATE }),
        process: (sample) => {
          if (said < 0) said = Math.round(sample.timestamp * RATE);
          const [left, right] = cleaner.push(planesOf(sample));
          if (!left.length) return null;
          const timestamp = said / RATE;
          said += left.length;
          return new AudioSample({
            data: planar([left, right]),
            format: "f32-planar",
            numberOfChannels: 2,
            sampleRate: RATE,
            timestamp,
          });
        },
      },
    });
    const lost = conversion.discardedTracks.some((t) => t.track.type === "video");
    if (!conversion.isValid || lost) return fail("This browser cannot write a copy of this file.");
    conversion.onProgress = (part) => onProgress(part, 1);
    signal.addEventListener("abort", () => void conversion.cancel());
    signal.throwIfAborted();
    await conversion.execute();
    return { ok: true as const };
  } catch (e) {
    if (signal.aborted) return fail("Cancelled");
    return fail(e instanceof Error ? e.message : String(e));
  } finally {
    input.dispose();
  }
}

function planesOf(sample: AudioSample): Stereo {
  return [0, 1].map((planeIndex) => {
    const out = new Float32Array(sample.numberOfFrames);
    sample.copyTo(out, { planeIndex, format: "f32-planar" });
    return out;
  }) as Stereo;
}
