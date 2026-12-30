import { AudioSample, AudioSampleSource, Output, type Target, WavOutputFormat } from "mediabunny";
import { mix, type Segment, segments } from "../media/mix";
import { RATE, type Stereo } from "../media/pcm";
import { type BlobOf, MediaPool } from "../media/pool";
import { Voices } from "../media/voices";
import { type Cut, lengthOf } from "../model/schema";

// mixes a second at a time and hands it to the encoder, from the sample it is given
export const soundtrack =
  (to: AudioSampleSource | null, heard: Segment[], voices: Voices, samples: number) =>
  async (from: number) => {
    const count = Math.min(RATE, samples - from);
    if (!to || count <= 0) return;
    const sample = new AudioSample({
      data: planar(await mix(heard, from, count, voices.read)),
      format: "f32-planar",
      numberOfChannels: 2,
      sampleRate: RATE,
      timestamp: from / RATE,
    });
    await to.add(sample);
    sample.close();
    voices.past(heard, from + count);
  };

interface SoundJob {
  cut: Cut;
  blobOf: BlobOf;
  target: Target;
  onProgress: (done: number, total: number) => void;
  signal: AbortSignal;
}

// what is heard, on its own, in a file every program opens
export async function exportSound({ cut, blobOf, target, onProgress, signal }: SoundJob) {
  const heard = segments(cut);
  if (!heard.length) return { ok: false as const, error: "Nothing in this video makes a sound." };
  const samples = Math.round((lengthOf(cut) / cut.project.fps) * RATE);
  const pool = new MediaPool(blobOf);
  const voices = new Voices((id) => pool.sound(id));
  const output = new Output({ format: new WavOutputFormat(), target });
  const audio = new AudioSampleSource({ codec: "pcm-s16" });
  output.addAudioTrack(audio);
  const add = soundtrack(audio, heard, voices, samples);
  try {
    await output.start();
    for (let at = 0; at < samples; at += RATE) {
      if (signal.aborted) throw signal.reason;
      await add(at);
      onProgress(Math.min(samples, at + RATE), samples);
    }
    await output.finalize();
    return { ok: true as const };
  } catch (e) {
    await output.cancel().catch(() => {});
    if (signal.aborted) return { ok: false as const, error: "Cancelled" };
    return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
  } finally {
    voices.close();
    pool.close();
  }
}

export function planar([left, right]: Stereo) {
  const out = new Float32Array(left.length * 2);
  out.set(left);
  out.set(right, left.length);
  return out;
}
