"use client";

import type { Engine } from "@arture/engine";
import { cn, Input, toast } from "@arture/ui";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { Photo } from "@/server/photos-schema";
import type { Viewport } from "../viewport";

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
const IDEAS = [
  "minimal",
  "texture",
  "nature",
  "city",
  "food",
  "office",
  "people",
  "abstract",
  "flowers",
  "ocean",
];
const NAME = { unsplash: "Unsplash", pexels: "Pexels", pixabay: "Pixabay" } as const;

export function PhotosTab({
  vp,
  engine,
  pageId,
}: {
  vp: Viewport;
  engine: Engine;
  pageId: string;
}) {
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Photo[]>([]);
  const [state, setState] = useState<"loading" | "idle" | "error" | "empty" | "end">("loading");
  const [missing, setMissing] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setQ(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const abort = new AbortController();
    setState("loading");
    fetch(`/api/photos?q=${encodeURIComponent(q)}&page=${page}`, { signal: abort.signal })
      .then((r) => r.json())
      .then((json) => {
        const r = Result.parse(json);
        setItems((prev) => (page === 1 ? r.photos : [...prev, ...r.photos]));
        // every provider unset means the deploy has no keys, not a failed search
        setMissing(r.missing.length === 3 ? r.missing.flatMap((m) => m.keys.slice(0, 1)) : []);
        setState(r.photos.length ? "idle" : page > 1 ? "end" : r.errors.length ? "error" : "empty");
      })
      .catch(() => !abort.signal.aborted && setState("error"));
    return () => abort.abort();
  }, [q, page]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting && state === "idle") setPage((p) => p + 1);
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [state]);

  const search = (v: string) => {
    setQuery(v);
    setQ(v.trim());
    setPage(1);
  };

  const place = async (p: Photo) => {
    setBusy(`${p.provider}:${p.id}`);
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
    if (!placed.success || placed.data.error)
      toast("Photo added from its source", {
        description:
          placed.success && placed.data.error === "cloudinary not configured"
            ? "Copying to your library is not set up on this server yet (CLOUDINARY keys), so it links to the original."
            : "It could not be copied to your library, so it links to the original.",
      });
    const url = placed.success ? placed.data.url : p.full;
    setBusy(null);
    const pg = engine.store.get(pageId)!;
    const scale = Math.min((pg.w * 0.6) / p.w, (pg.h * 0.6) / p.h);
    const w = Math.round(p.w * scale);
    const h = Math.round(p.h * scale);
    const c = vp.toWorld();
    const r = vp.apply("Add photo", [
      {
        op: "create",
        id: "tmp_1",
        type: "image",
        parentId: pageId,
        props: {
          name: `Photo by ${p.author}`,
          x: Math.round(c.x - w / 2),
          y: Math.round(c.y - h / 2),
          w,
          h,
          asset: url,
          fit: "crop",
        },
      },
    ]);
    if (r.ids.tmp_1) engine.select([r.ids.tmp_1]);
  };

  return (
    <>
      <div className="shrink-0 space-y-2 border-border border-b p-3">
        <div className="relative">
          <Search
            size={14}
            strokeWidth={1.5}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-subtle"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search photos"
            aria-label="Search photos"
            className="pl-7"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {IDEAS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => search(w)}
              className="h-6 rounded-sm border border-border px-2 text-fg-muted text-xs hover:border-border-strong hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
            >
              {w}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {missing.length > 0 ? (
          <div role="alert" className="space-y-2 px-2 py-6 text-center text-xs">
            <p className="font-medium text-fg">Photo search is not connected yet</p>
            <p className="text-fg-muted">
              This server has no stock photo keys. Add{" "}
              {missing.map((k, i) => (
                <span key={k}>
                  {i > 0 && (i === missing.length - 1 ? " or " : ", ")}
                  <code className="font-mono text-fg">{k}</code>
                </span>
              ))}{" "}
              to the environment and redeploy.
            </p>
          </div>
        ) : state === "error" && items.length === 0 ? (
          <p role="alert" className="px-2 py-6 text-center text-fg-muted text-xs">
            Photos could not load right now. Try another word or check again in a minute.
          </p>
        ) : state === "empty" ? (
          <p className="px-2 py-6 text-center text-fg-muted text-xs">
            No photos for “{q}”. Try a broader word.
          </p>
        ) : (
          <div className="columns-2 gap-2">
            {items.map((p) => {
              const key = `${p.provider}:${p.id}`;
              return (
                <figure key={key} className="group relative mb-2 break-inside-avoid">
                  <button
                    type="button"
                    aria-label={`Add photo by ${p.author}`}
                    disabled={busy !== null}
                    onClick={() => void place(p)}
                    className={cn(
                      "block w-full overflow-hidden rounded-sm focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
                      busy === key && "animate-pulse",
                    )}
                    style={{
                      aspectRatio: `${p.w} / ${p.h}`,
                      background: p.color ?? "var(--surface-hover)",
                    }}
                  >
                    {/* biome-ignore lint/performance/noImgElement: provider cdn thumbnails, already sized */}
                    <img
                      src={p.thumb}
                      alt={p.alt}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="size-full object-cover"
                    />
                  </button>
                  <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-black/55 px-1.5 py-1 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                    <a
                      className="pointer-events-auto underline-offset-2 hover:underline"
                      href={p.authorUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {p.author}
                    </a>{" "}
                    on {NAME[p.provider]}
                  </figcaption>
                </figure>
              );
            })}
            {state === "loading" &&
              [...Array(6).keys()].map((i) => (
                <span
                  key={i}
                  className="mb-2 block aspect-4/5 animate-pulse rounded-sm bg-surface-hover"
                />
              ))}
          </div>
        )}
        <div ref={sentinel} className="h-px" />
      </div>
    </>
  );
}
