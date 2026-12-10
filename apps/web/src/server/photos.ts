import { createHash } from "node:crypto";
import { Hono } from "hono";
import { z } from "zod";
import { server } from "./context";
import { Photo } from "./photos-schema";

type Provider = (q: string, page: number) => Promise<Photo[]>;

const get = async (url: string, headers: Record<string, string> = {}) => {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.json() as Promise<unknown>;
};

const U = z.object({
  id: z.string(),
  width: z.number(),
  height: z.number(),
  alt_description: z.string().nullable(),
  color: z.string().nullable(),
  urls: z.object({ small: z.string(), regular: z.string() }),
  user: z.object({ name: z.string(), links: z.object({ html: z.string() }) }),
  links: z.object({ download_location: z.string() }),
});
// the access key is the same value under either name
const unsplashKey = () =>
  process.env.UNSPLASH_ACCESS_KEY || process.env.NEXT_PUBLIC_UNSPLASH_CLIENT_ID;
const unsplash: Provider = async (q, page) => {
  const key = unsplashKey();
  if (!key) return [];
  const auth = { Authorization: `Client-ID ${key}` };
  const json = q
    ? z
        .object({ results: z.array(U) })
        .parse(
          await get(
            `https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=24&page=${page}&content_filter=high`,
            auth,
          ),
        ).results
    : z.array(U).parse(await get(`https://api.unsplash.com/photos?per_page=24&page=${page}`, auth));
  return json.map((p) => ({
    id: p.id,
    provider: "unsplash",
    w: p.width,
    h: p.height,
    thumb: p.urls.small,
    full: p.urls.regular,
    alt: p.alt_description ?? "",
    color: p.color ?? undefined,
    author: p.user.name,
    authorUrl: `${p.user.links.html}?utm_source=arture&utm_medium=referral`,
    track: p.links.download_location,
  }));
};

const P = z.object({
  id: z.number(),
  width: z.number(),
  height: z.number(),
  alt: z.string().nullable(),
  avg_color: z.string().nullable(),
  photographer: z.string(),
  photographer_url: z.string(),
  src: z.object({ medium: z.string(), large2x: z.string() }),
});
const pexels: Provider = async (q, page) => {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return [];
  const url = q
    ? `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=24&page=${page}`
    : `https://api.pexels.com/v1/curated?per_page=24&page=${page}`;
  const { photos } = z.object({ photos: z.array(P) }).parse(await get(url, { Authorization: key }));
  return photos.map((p) => ({
    id: String(p.id),
    provider: "pexels",
    w: p.width,
    h: p.height,
    thumb: p.src.medium,
    full: p.src.large2x,
    alt: p.alt ?? "",
    color: p.avg_color ?? undefined,
    author: p.photographer,
    authorUrl: p.photographer_url,
  }));
};

const X = z.object({
  id: z.number(),
  imageWidth: z.number(),
  imageHeight: z.number(),
  tags: z.string(),
  user: z.string(),
  user_id: z.number(),
  webformatURL: z.string(),
  largeImageURL: z.string(),
});
const pixabay: Provider = async (q, page) => {
  const key = process.env.PIXABAY_API_KEY;
  if (!key) return [];
  const url = `https://pixabay.com/api/?key=${key}&q=${encodeURIComponent(q)}&image_type=photo&safesearch=true&per_page=24&page=${page}${q ? "" : "&editors_choice=true"}`;
  const { hits } = z.object({ hits: z.array(X) }).parse(await get(url));
  return hits.map((p) => ({
    id: String(p.id),
    provider: "pixabay",
    w: p.imageWidth,
    h: p.imageHeight,
    thumb: p.webformatURL,
    full: p.largeImageURL,
    alt: p.tags,
    author: p.user,
    authorUrl: `https://pixabay.com/users/${p.user}-${p.user_id}/`,
  }));
};

const PROVIDERS = { unsplash, pexels, pixabay };
// names of the env keys each provider reads, so the editor can say what is missing
const KEY_NAMES = {
  unsplash: ["UNSPLASH_ACCESS_KEY", "NEXT_PUBLIC_UNSPLASH_CLIENT_ID"],
  pexels: ["PEXELS_API_KEY"],
  pixabay: ["PIXABAY_API_KEY"],
} as const;
const Query = z.object({
  q: z.string().trim().max(80).default(""),
  page: z.coerce.number().int().min(1).max(50).default(1),
});
// only images we searched for may be copied into our cloudinary
const SOURCES =
  /^https:\/\/(images\.unsplash\.com|images\.pexels\.com|pixabay\.com|cdn\.pixabay\.com)\//;
const Place = z.object({
  provider: Photo.shape.provider,
  id: z.string().regex(/^[\w-]+$/),
  url: z.string().regex(SOURCES),
  track: z
    .string()
    .regex(/^https:\/\/api\.unsplash\.com\//)
    .optional(),
});

export const photos = new Hono()
  .get("/", async (c) => {
    const query = Query.safeParse(c.req.query());
    if (!query.success) return c.json({ ok: false as const, error: query.error.message }, 400);
    const { q, page } = query.data;
    const settled = await Promise.allSettled(Object.values(PROVIDERS).map((p) => p(q, page)));
    const lists = settled.map((s) => (s.status === "fulfilled" ? s.value : []));
    const names = Object.keys(PROVIDERS);
    const errors = settled.flatMap((s, i) => (s.status === "rejected" ? [names[i]!] : []));
    // interleave so one provider never fills the first screen
    const out: Photo[] = [];
    for (let i = 0; i < 24; i++) for (const l of lists) if (l[i]) out.push(l[i]!);
    if (out.length)
      c.header("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    const missing = Object.entries(KEY_NAMES).flatMap(([name, keys]) =>
      keys.some((k) => process.env[k]) ? [] : [{ provider: name, keys: [...keys] }],
    );
    return c.json({ ok: true as const, photos: out, errors, missing });
  })
  // copying spends our cloudinary quota, so it needs a session (guests sign in anonymously)
  .post("/place", async (c) => {
    const { auth } = await server();
    if (!(await auth.api.getSession({ headers: c.req.raw.headers })))
      return c.json({ ok: false as const, error: "sign in required" }, 401);
    const body = Place.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ ok: false as const, error: body.error.message }, 400);
    const { provider, id, url, track } = body.data;
    if (provider === "unsplash" && track && unsplashKey())
      void fetch(track, {
        headers: {
          Authorization: `Client-ID ${unsplashKey()}`,
        },
      }).catch(() => {});
    const copy = await toCloudinary(`stock/${provider}-${id}`, url);
    return c.json(
      copy.ok
        ? { ok: true as const, url: copy.url }
        : { ok: true as const, url, error: copy.error },
    );
  });

// signed upload by remote url; the same public id is reused, so a photo is stored once
async function toCloudinary(publicId: string, file: string) {
  const {
    CLOUDINARY_CLOUD_NAME: cloud,
    CLOUDINARY_API_KEY: key,
    CLOUDINARY_API_SECRET: secret,
  } = process.env;
  if (!cloud || !key || !secret) return { ok: false as const, error: "cloudinary not configured" };
  const timestamp = Math.floor(Date.now() / 1000);
  const params = `folder=arture&overwrite=false&public_id=${publicId}&timestamp=${timestamp}`;
  const signature = createHash("sha1")
    .update(params + secret)
    .digest("hex");
  const form = new FormData();
  for (const [k, v] of Object.entries({
    file,
    folder: "arture",
    overwrite: "false",
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: key,
    signature,
  }))
    form.append(k, v);
  try {
    const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(15000),
    });
    const json = z.object({ secure_url: z.string().url() }).safeParse(await r.json());
    return json.success
      ? { ok: true as const, url: json.data.secure_url }
      : { ok: false as const, error: `cloudinary ${r.status}` };
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
  }
}
