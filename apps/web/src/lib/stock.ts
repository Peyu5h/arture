import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { Photo } from "@/server/photos-schema";

const Result = z.object({
  ok: z.literal(true),
  photos: z.array(Photo),
  errors: z.array(z.string()),
  missing: z.array(z.object({ provider: z.string(), keys: z.array(z.string()) })),
});
const Placed = z.object({
  ok: z.literal(true),
  url: z.string().url(),
  error: z.string().optional(),
});

export type PhotoShape = "wide" | "tall" | "square";

export async function searchPhotos(
  q: string,
  page = 1,
  signal?: AbortSignal,
  shape?: PhotoShape | undefined,
) {
  const query = new URLSearchParams({ q, page: String(page), ...(shape && { shape }) });
  const r = await fetch(`/api/photos?${query}`, {
    ...(signal && { signal }),
  });
  return Result.parse(await r.json());
}

// copies a photo into our library, since some sources let their links expire.
// falls back to the source link and says why
export async function keepPhoto(
  p: Pick<Photo, "provider" | "id" | "full" | "track">,
): Promise<{ url: string; error?: string }> {
  const send = () =>
    fetch("/api/photos/place", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider: p.provider, id: p.id, url: p.full, track: p.track }),
    });
  let res = await send().catch(() => null);
  // guests get an anonymous session the first time they place a photo
  if (res?.status === 401) res = await authClient.signIn.anonymous().then(send, () => null);
  const placed = Placed.safeParse(await res?.json().catch(() => null));
  if (!placed.success) return { url: p.full, error: "not copied" };
  return placed.data.error
    ? { url: placed.data.url, error: placed.data.error }
    : { url: placed.data.url };
}
