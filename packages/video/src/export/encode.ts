import {
  type AudioCodec,
  AudioSample,
  AudioSampleSource,
  CanvasSource,
  getFirstEncodableAudioCodec,
  getFirstEncodableVideoCodec,
  Mp4OutputFormat,
  Output,
  Quality,
  StreamTarget,
  type StreamTargetChunk,
  type VideoCodec,
} from "mediabunny";
import { mix, segments } from "../media/mix";
import { PcmReader, RATE, type Stereo } from "../media/pcm";
import { type BlobOf, MediaPool } from "../media/pool";
import { type Cut, endOf } from "../model/schema";
import { Scene } from "../render/scene";

export interface ExportSize {
  w: number;
  h: number;
}
const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

// 720 or 1080 on the short side, whatever the shape; encoders need even sides
export function exportSize(project: ExportSize, short: number): ExportSize {
  const k = short / Math.min(project.w, project.h);
  return { w: even(project.w * k), h: even(project.h * k) };
}

// about 10 Mbit/s for 1080p at 30 fps
export const videoBitrate = ({ w, h }: ExportSize, fps: number) =>
  Math.round(w * h * Math.max(30, fps) * 0.16);
const AUDIO_BITRATE = 192_000;

export interface Codecs {
  video: VideoCodec | null;
  audio: AudioCodec | null;
}

// H.264 and AAC play everywhere; the rest are what an mp4 can hold when a browser lacks them
export async function pickCodecs(size: ExportSize, fps: number): Promise<Codecs> {
  if (typeof VideoEncoder === "undefined") return { video: null, audio: null };
  const quality = new Quality({ bitrate: videoBitrate(size, fps) });
  const [video, audio] = await Promise.all([
    getFirstEncodableVideoCodec(["avc", "vp9", "av1"], {
      width: size.w,
      height: size.h,
      frameRate: fps,
      quality,
    }),
    typeof AudioEncoder === "undefined"
      ? null
      : getFirstEncodableAudioCodec(["aac", "opus"], {
          numberOfChannels: 2,
          sampleRate: RATE,
          quality: new Quality({ bitrate: AUDIO_BITRATE }),
        }),
  ]);
  return { video, audio };
}

export interface ExportJob {
  cut: Cut;
  size: ExportSize;
  blobOf: BlobOf;
  target: WritableStream<StreamTargetChunk>;
  onProgress: (done: number, total: number) => void;
  signal: AbortSignal;
}
export type ExportResult = ({ ok: true; frames: number } & Codecs) | { ok: false; error: string };

// draws, mixes and encodes one second at a time, so memory does not grow with length
export async function exportCut(job: ExportJob): Promise<ExportResult> {
  const { cut, size, signal } = job;
  const { fps } = cut.project;
  const total = Math.max(0, ...cut.tracks.flatMap((t) => t.clips.map(endOf)));
  if (!total) return { ok: false, error: "The timeline is empty." };
  const codecs = await pickCodecs(size, fps);
  if (!codecs.video)
    return { ok: false, error: "This browser cannot encode video. Try a current Chrome or Edge." };
  const heard = codecs.audio ? segments(cut) : [];

  const pool = new MediaPool(job.blobOf);
  const scene = new Scene(pool);
  const voices = new Map<string, PcmReader>();
  const canvas = new OffscreenCanvas(size.w, size.h);
  const ctx = canvas.getContext("2d", { alpha: false })!;
  // room for the index is kept at the start of the file, so it can play while it downloads
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "reserve" }),
    target: new StreamTarget(job.target, { chunked: true, chunkSize: 1 << 22 }),
  });
  const video = new CanvasSource(canvas, {
    codec: codecs.video,
    quality: new Quality({ bitrate: videoBitrate(size, fps) }),
    keyFrameInterval: 2,
  });
  output.addVideoTrack(video, { frameRate: fps, maximumPacketCount: total + 1 });
  const samples = Math.round((total / fps) * RATE);
  const audio = heard.length
    ? new AudioSampleSource({
        codec: codecs.audio!,
        quality: new Quality({ bitrate: AUDIO_BITRATE }),
      })
    : null;
  if (audio) output.addAudioTrack(audio, { maximumPacketCount: Math.ceil(samples / 960) + 32 });

  const read = (key: string, asset: string) => {
    let v = voices.get(key);
    if (!v) {
      v = new PcmReader(pool.sound(asset));
      voices.set(key, v);
    }
    return v;
  };
  const addSound = async (from: number) => {
    const count = Math.min(RATE, samples - from);
    if (!audio || count <= 0) return;
    const sound = await mix(heard, from, count, (s, at, n) => read(s.key, s.asset).read(at, n));
    const sample = new AudioSample({
      data: planar(sound),
      format: "f32-planar",
      numberOfChannels: 2,
      sampleRate: RATE,
      timestamp: from / RATE,
    });
    await audio.add(sample);
    sample.close();
    for (const [key, v] of voices) {
      if (heard.some((s) => s.key === key && s.end > from + count)) continue;
      v.close();
      voices.delete(key);
    }
  };

  try {
    await output.start();
    for (let f = 0; f < total; f++) {
      if (signal.aborted) throw signal.reason;
      if (f % fps === 0) await addSound((f / fps) * RATE);
      const problem = await scene.ready(cut, f);
      if (problem) throw new Error(problem);
      scene.draw(ctx, cut, f);
      await video.add(f / fps, 1 / fps);
      job.onProgress(f + 1, total);
    }
    await output.finalize();
    return { ok: true, frames: total, ...codecs, audio: audio ? codecs.audio : null };
  } catch (e) {
    await output.cancel().catch(() => {});
    if (signal.aborted) return { ok: false, error: "Cancelled" };
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  } finally {
    scene.close();
    for (const v of voices.values()) v.close();
    pool.close();
  }
}

function planar([left, right]: Stereo) {
  const out = new Float32Array(left.length * 2);
  out.set(left);
  out.set(right, left.length);
  return out;
}
