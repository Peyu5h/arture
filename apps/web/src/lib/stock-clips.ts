import { authClient } from "@/lib/auth-client";
import { type Clip, Clips } from "@/server/clips-schema";

export async function searchClips(
  q: string,
  page: number,
  shape: "wide" | "tall" | "square",
  signal: AbortSignal,
) {
  const r = await fetch(`/api/clips?${new URLSearchParams({ q, page: String(page), shape })}`, {
    signal,
  });
  return Clips.parse(await r.json());
}

type Size = { w: number; h: number };
// the smallest file that fills the frame, and never one far larger than the frame itself
export function fileFor(files: Clip["files"], frame: Size) {
  const most = frame.w * frame.h * 1.5;
  const small = files.toSorted((a, b) => a.w * a.h - b.w * b.h);
  const fits = small.filter((f) => f.w * f.h <= most);
  // a little stretched is not seen
  return (
    fits.find((f) => Math.max(frame.w / f.w, frame.h / f.h) <= 1.12) ?? fits.at(-1) ?? small[0]!
  );
}

// the file itself, straight from its source or else by way of our server
export async function fetchClip(url: string, signal?: AbortSignal): Promise<Blob> {
  const blob = async (r: Response) => {
    if (!r.ok) throw new Error(`stock file ${r.status}`);
    return r.blob();
  };
  const opts = signal ? { signal } : {};
  try {
    return await blob(await fetch(url, opts));
  } catch (e) {
    if (signal?.aborted) throw e;
  }
  const send = () => fetch(`/api/clips/file?url=${encodeURIComponent(url)}`, opts);
  let r = await send();
  if (r.status === 401) {
    await authClient.signIn.anonymous();
    r = await send();
  }
  return blob(r);
}
