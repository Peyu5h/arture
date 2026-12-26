import { Hono } from "hono";
import { z } from "zod";
import type { Clip } from "./clips-schema";
import { clean, merge } from "./photo-rank";
import { sessionOf } from "./session";

type Shape = "wide" | "tall" | "square" | undefined;
type Provider = (q: string, page: number, shape: Shape, key: string) => Promise<Clip[]>;
const DAY = 86_400;
const EACH = 20;

const get = async (url: string, headers: Record<string, string> = {}) => {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.json() as Promise<unknown>;
};
const small = (files: Clip["files"]) => files.toSorted((a, b) => a.w * a.h - b.w * b.h);

const P = z.object({
  id: z.number(),
  width: z.number(),
  height: z.number(),
  duration: z.number(),
  url: z.url(),
  image: z.url(),
  user: z.object({ name: z.string(), url: z.url() }),
  video_files: z.array(
    z.object({
      file_type: z.string(),
      width: z.number().nullable(),
      height: z.number().nullable(),
      link: z.url(),
    }),
  ),
});
const pexels: Provider = async (q, page, shape, key) => {
  const facing = shape && { wide: "landscape", tall: "portrait", square: "square" }[shape];
  const url = `https://api.pexels.com/v1/videos/search?query=${encodeURIComponent(q)}&per_page=${EACH}&page=${page}${facing ? `&orientation=${facing}` : ""}`;
  const { videos } = z.object({ videos: z.array(P) }).parse(await get(url, { Authorization: key }));
  return videos.flatMap((v) => {
    const files = small(
      v.video_files.flatMap((f) =>
        f.file_type === "video/mp4" && f.width && f.height
          ? [{ w: f.width, h: f.height, url: f.link }]
          : [],
      ),
    );
    if (!files[0]) return [];
    // its address says what is in it
    const alt = (/\/video\/([^/]+?)-?\d*\/?$/.exec(v.url)?.[1] ?? "").replaceAll("-", " ");
    return {
      id: String(v.id),
      provider: "pexels" as const,
      w: v.width,
      h: v.height,
      seconds: v.duration,
      thumb: v.image,
      preview: files[0].url,
      files,
      alt,
      author: v.user.name,
      authorUrl: v.user.url,
      page: v.url,
    };
  });
};

const File = z.object({
  url: z.string(),
  width: z.number(),
  height: z.number(),
  thumbnail: z.string(),
});
const X = z.object({
  id: z.number(),
  pageURL: z.url(),
  tags: z.string(),
  duration: z.number(),
  user: z.string(),
  user_id: z.number(),
  videos: z.record(z.string(), File),
});
const pixabay: Provider = async (q, page, shape, key) => {
  const url = `https://pixabay.com/api/videos/?key=${key}&q=${encodeURIComponent(q)}&safesearch=true&per_page=${EACH}&page=${page}`;
  const { hits } = z.object({ hits: z.array(X) }).parse(await get(url));
  return hits.flatMap((v) => {
    const all = Object.values(v.videos).filter((f) => f.url && f.width);
    const files = small(all.map((f) => ({ w: f.width, h: f.height, url: f.url })));
    const [least, best] = [files[0], files.at(-1)];
    // it cannot be asked for a shape
    const facing = best && Math.sign(Math.round((best.w / best.h - 1) * 5));
    if (!least || !best || (shape && facing !== { wide: 1, square: 0, tall: -1 }[shape])) return [];
    return {
      id: String(v.id),
      provider: "pixabay" as const,
      w: best.w,
      h: best.h,
      seconds: v.duration,
      thumb: all.find((f) => f.url === least.url)!.thumbnail,
      preview: least.url,
      files,
      alt: v.tags,
      author: v.user,
      authorUrl: `https://pixabay.com/users/${encodeURIComponent(v.user)}-${v.user_id}/`,
      page: v.pageURL,
    };
  });
};

const PROVIDERS = { pexels, pixabay };
const KEYS = { pexels: "PEXELS_API_KEY", pixabay: "PIXABAY_API_KEY" } as const;
const names = Object.keys(PROVIDERS) as (keyof typeof PROVIDERS)[];
// what an empty search shows, another each day
const THEMES = [
  "ocean waves aerial",
  "city street evening",
  "coffee pouring close up",
  "forest morning light",
  "hands making pottery",
  "clouds timelapse",
  "friends walking beach",
];

const Query = z.object({
  q: z.string().trim().max(80).default(""),
  page: z.coerce.number().int().min(1).max(50).default(1),
  shape: z.enum(["wide", "tall", "square"]).optional(),
});
// the only places files may be passed on from
const SOURCES = /^https:\/\/(videos\.pexels\.com|player\.vimeo\.com|cdn\.pixabay\.com)\//;
const Used = z.object({
  track: z.string().regex(/^https:\/\/api\.unsplash\.com\/photos\/[\w-]+\/download\b/),
});
const MOST = 120_000_000;

export const clips = new Hono()
  .get("/", async (c) => {
    const query = Query.safeParse(c.req.query());
    if (!query.success) return c.json({ ok: false as const, error: query.error.message }, 400);
    const { page, shape } = query.data;
    const day = Math.floor(Date.now() / 1000 / DAY);
    const q = clean(query.data.q) || THEMES[day % THEMES.length]!;
    const missing = names.filter((n) => !process.env[KEYS[n]]).map((n) => KEYS[n]);
    const settled = await Promise.allSettled(
      names.map((n) => {
        const key = process.env[KEYS[n]];
        return key ? PROVIDERS[n](q, page, shape, key) : [];
      }),
    );
    const errors = settled.flatMap((s, i) => (s.status === "rejected" ? [names[i]!] : []));
    const found = merge(
      q,
      settled.map((s) => (s.status === "fulfilled" ? s.value : [])),
    );
    // both ask that the same search is not sent again within a day
    if (found.length)
      c.header("Cache-Control", `public, max-age=3600, s-maxage=${DAY}, stale-while-revalidate`);
    return c.json({ ok: true as const, clips: found, errors, missing });
  })
  // one of the photo sources counts what is used, and asks to be told
  .post("/used", async (c) => {
    const body = Used.safeParse(await c.req.json().catch(() => null));
    const key = process.env.UNSPLASH_ACCESS_KEY || process.env.NEXT_PUBLIC_UNSPLASH_CLIENT_ID;
    if (!body.success || !key) return c.json({ ok: false as const, error: "nothing to tell" }, 400);
    const r = await get(body.data.track, { Authorization: `Client-ID ${key}` }).catch(() => null);
    return c.json({ ok: !!r });
  })
  // for files another site may not read itself. it costs our bandwidth, so it needs a session
  .get("/file", async (c) => {
    if (!(await sessionOf(c.req.raw)))
      return c.json({ ok: false as const, error: "sign in required" }, 401);
    const url = c.req.query("url") ?? "";
    if (!SOURCES.test(url)) return c.json({ ok: false as const, error: "not a stock file" }, 400);
    const r = await fetch(url, { signal: c.req.raw.signal, redirect: "error" }).catch(() => null);
    const bytes = Number(r?.headers.get("content-length") ?? 0);
    if (!r?.ok || !r.body || !r.headers.get("content-type")?.startsWith("video/") || bytes > MOST)
      return c.json({ ok: false as const, error: "the file is not there" }, 502);
    return new Response(r.body, {
      headers: {
        "content-type": "video/mp4",
        "cache-control": "private, max-age=3600",
        ...(bytes && { "content-length": String(bytes) }),
      },
    });
  });
