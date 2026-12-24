import type { Asset } from "../model/schema";
import { openInput } from "./input";

export type Probed = Pick<Asset, "kind" | "mime" | "seconds" | "w" | "h" | "sound">;
type Result = { ok: true; media: Probed } | { ok: false; error: string };

const CODECS: Record<string, string> = {
  avc: "H.264",
  hevc: "HEVC (H.265)",
  prores: "ProRes",
  av1: "AV1",
  vp8: "VP8",
  vp9: "VP9",
  aac: "AAC",
};
const named = (codec: string | null) =>
  codec ? (CODECS[codec] ?? codec.toUpperCase()) : "unknown";

// what a file is and whether this browser can play it, read from its headers
export async function probe(file: Blob): Promise<Result> {
  if (file.type.startsWith("image/")) return probeImage(file);
  if (typeof VideoDecoder === "undefined")
    return { ok: false, error: "This browser cannot decode video. Try a current Chrome or Edge." };
  const input = openInput(file);
  try {
    if (!(await input.canRead()))
      return { ok: false, error: "Not a video, sound or picture this editor can read." };
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    const mime = file.type || (await input.getMimeType()).split(";")[0]!;
    const sound = !!audio && (await audio.canDecode());
    if (video) {
      if (!(await video.canDecode())) {
        const codec = named(await video.getCodec());
        return {
          ok: false,
          error: `This browser cannot decode ${codec} video. H.264 always works.`,
        };
      }
      return {
        ok: true,
        media: {
          kind: "video",
          mime,
          sound,
          seconds: await video.computeDuration(),
          w: await video.getDisplayWidth(),
          h: await video.getDisplayHeight(),
        },
      };
    }
    if (!audio) return { ok: false, error: "There is no picture or sound in this file." };
    if (!sound)
      return {
        ok: false,
        error: `This browser cannot decode ${named(await audio.getCodec())} sound.`,
      };
    const seconds = await audio.computeDuration();
    return { ok: true, media: { kind: "audio", mime, sound, seconds, w: 0, h: 0 } };
  } catch (e) {
    return {
      ok: false,
      error: `The file looks damaged. ${e instanceof Error ? e.message : ""}`.trim(),
    };
  } finally {
    input.dispose();
  }
}

async function probeImage(file: Blob): Promise<Result> {
  try {
    const bitmap = await createImageBitmap(file);
    const { width: w, height: h } = bitmap;
    bitmap.close();
    return { ok: true, media: { kind: "image", mime: file.type, seconds: 0, w, h, sound: false } };
  } catch {
    return { ok: false, error: "This browser cannot open this kind of picture." };
  }
}

const CHUNK = 1 << 20;

// a fingerprint of the size and three 1 MB pieces: hashing a 4 GB file whole would need it in memory
export async function fingerprint(file: Blob) {
  const at = [0, Math.max(0, Math.floor((file.size - CHUNK) / 2)), Math.max(0, file.size - CHUNK)];
  const parts = await Promise.all(at.map((o) => file.slice(o, o + CHUNK).arrayBuffer()));
  const all = await new Blob([String(file.size), ...parts]).arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", all));
  return [...hash.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
