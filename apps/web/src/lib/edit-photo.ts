import { sourceSize } from "@arture/engine";
import type { PhotoEdit } from "@arture/schema";
import { z } from "zod";
import { blobs, LOCAL_PREFIX, type LocalFile } from "./blobs";
import { cloudCopy, post } from "./cloud-copy";
import { images } from "./images";
import { mostChanged, sample } from "./pixels";
import { keepPhoto } from "./stock";
import { storeFile } from "./store-file";

export type Edited = { ok: true; url: string; w: number; h: number } | { ok: false; error: string };
type Copied = { ok: true; url: string } | { ok: false; error: string };

const PATIENCE = 60_000;
const EVERY = 2000;
const Answer = z.union([
  z.object({ ok: z.literal(true), url: z.string().url() }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);
const failed = (error: string) => ({ ok: false as const, error });

// what a stock photo's own address says about it
const STOCK = [
  [/^https:\/\/images\.unsplash\.com\/([\w-]+)/, "unsplash"],
  [/^https:\/\/images\.pexels\.com\/photos\/(\d+)\//, "pexels"],
  [/^https:\/\/(?:cdn\.)?pixabay\.com\/[\w/-]*?([\w-]+)\.\w+/, "pixabay"],
] as const;

async function uploaded(f: LocalFile): Promise<Copied> {
  const url = await cloudCopy(f);
  return url
    ? { ok: true, url }
    : failed("The photo could not be uploaded. Check your connection.");
}

// a photo can only be edited where our cloud can read it
async function inCloud(asset: string): Promise<Copied> {
  if (asset.startsWith("https://res.cloudinary.com/")) return { ok: true, url: asset };
  if (asset.startsWith(LOCAL_PREFIX)) {
    const f = await blobs.get(asset.slice(LOCAL_PREFIX.length));
    return f
      ? uploaded(f)
      : failed("This photo is only on the device it was added from. Edit it there.");
  }
  // one of ours, from an example
  if (asset.startsWith("/")) {
    const blob = await fetch(asset).then((r) => r.blob());
    const f = await storeFile(new File([blob], asset.split("/").at(-1)!, { type: blob.type }));
    return typeof f === "string" ? failed(f) : uploaded(f);
  }
  for (const [address, provider] of STOCK) {
    const id = address.exec(asset)?.[1];
    if (!id) continue;
    const kept = await keepPhoto({ provider, id, full: asset });
    return kept.error
      ? failed("The photo could not be copied to edit.")
      : { ok: true, url: kept.url };
  }
  return failed("Only photos you uploaded or picked from the photo search can be edited.");
}

// cloudinary answers 423 (or 420) while it makes the picture, then serves it from its cache
async function ready(url: string, signal: AbortSignal) {
  for (;;) {
    const r = await fetch(url, { signal });
    if (r.ok) {
      await r.blob();
      return true;
    }
    if (r.status !== 423 && r.status !== 420) {
      console.warn("photo edit refused", r.status, r.headers.get("x-cld-error"));
      return false;
    }
    await new Promise((next) => setTimeout(next, EVERY));
  }
}

async function make(asset: string, { edit, what, ratio }: PhotoEdit, signal: AbortSignal) {
  // punctuation is not part of a name, and the server takes none
  const thing = what?.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const from = await inCloud(asset);
  if (!from.ok) return from;
  const body = { url: from.url, edit, ...(thing && { what: thing }), ...(ratio && { ratio }) };
  const answer = Answer.safeParse(await post("/api/images/edit", body, signal));
  if (!answer.success) return failed("The photo editor did not answer. Try again.");
  if (!answer.data.ok) return answer.data;
  const { url } = answer.data;
  const picture = (await ready(url, signal)) ? await images.load(url) : undefined;
  if (!picture) return failed("That edit did not work on this photo. Try another way or photo.");
  const { w, h } = sourceSize(picture);
  const before = edit === "erase" ? await images.load(asset) : undefined;
  const [a, b] = [before && sample(before, 96), sample(picture, 96)];
  if (a && b && mostChanged(a, b) < 8)
    return failed(`Nothing called "${thing}" was found in the photo. Try plainer words.`);
  return { ok: true as const, url, w, h };
}

// makes an edited copy of a photo and waits until it can be drawn
export async function editPhoto(
  asset: string,
  edit: PhotoEdit,
  stop?: AbortSignal,
): Promise<Edited> {
  const late = AbortSignal.timeout(PATIENCE);
  const signal = stop ? AbortSignal.any([stop, late]) : late;
  const over = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  });
  try {
    signal.throwIfAborted();
    // an upload cannot be called off, but nobody has to wait for it
    return await Promise.race([make(asset, edit, signal), over]);
  } catch {
    if (stop?.aborted) return failed("Stopped.");
    if (late.aborted)
      return failed("This is taking longer than a minute. Try again shortly, it may be ready.");
    return failed("The photo editor could not be reached. Check your connection and try again.");
  }
}
