"use client";

import type { Engine } from "@arture/engine";
import { Input, toast } from "@arture/ui";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { keepPhoto, type PhotoShape, searchPhotos } from "@/lib/stock";
import type { Photo } from "@/server/photos-schema";
import type { Viewport } from "../viewport";
import { Filter, Heading } from "./heading";
import { keyOf, PhotoGrid } from "./photo-grid";

const SHAPES = [
  ["", "Any shape"],
  ["wide", "Wide"],
  ["tall", "Tall"],
  ["square", "Square"],
] as const;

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
  const [shape, setShape] = useState<PhotoShape | undefined>();
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Photo[]>([]);
  const [state, setState] = useState<"loading" | "idle" | "error" | "empty" | "end">("loading");
  const [missing, setMissing] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(query.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const abort = new AbortController();
    setState("loading");
    if (page === 1) setItems([]);
    searchPhotos(q, page, abort.signal, shape)
      .then((r) => {
        setItems((prev) => {
          const have = new Set(prev.map(keyOf));
          return [...prev, ...r.photos.filter((p) => !have.has(keyOf(p)))];
        });
        // every provider unset means the deploy has no keys, not a failed search
        setMissing(r.missing.length === 3 ? r.missing.flatMap((m) => m.keys.slice(0, 1)) : []);
        setState(r.photos.length ? "idle" : page > 1 ? "end" : r.errors.length ? "error" : "empty");
      })
      .catch(() => !abort.signal.aborted && setState("error"));
    return () => abort.abort();
  }, [q, page, shape]);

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

  const pickShape = (v: string | undefined) => {
    setPage(1);
    setShape(SHAPES.map(([id]) => id).find((id): id is PhotoShape => id !== "" && id === v));
  };

  const place = async (p: Photo) => {
    setBusy(keyOf(p));
    const { url, error } = await keepPhoto(p);
    if (error)
      toast("Photo added from its source", {
        description:
          error === "cloudinary not configured"
            ? "Copying to your library is not set up on this server yet (CLOUDINARY keys), so it links to the original."
            : "It could not be copied to your library, so it links to the original.",
      });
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
      <div className="shrink-0 border-border border-b p-3">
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search photos"
            aria-label="Search photos"
            className="pl-7"
          />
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
          <div className="px-4 py-10 text-center text-xs">
            <p className="font-medium text-fg">No photos for “{q}”</p>
            <p className="pt-1 text-fg-muted">
              {shape ? "Other shapes may have some." : "Name the subject in one or two words."}
            </p>
            {shape && (
              <button
                type="button"
                onClick={() => pickShape(undefined)}
                className="mt-3 h-7 rounded-sm border border-border px-2.5 text-fg transition-colors duration-(--duration-fast) hover:border-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
              >
                Show any shape
              </button>
            )}
          </div>
        ) : (
          <>
            <Heading
              side={
                <Filter label="Photo shape" value={shape} onChange={pickShape} options={SHAPES} />
              }
            >
              {q ? "Best matches" : "Picked for today"}
            </Heading>
            <PhotoGrid
              items={items}
              busy={busy}
              loading={state === "loading"}
              onPick={place}
              onBroken={(p) => setItems((all) => all.filter((x) => x !== p))}
            />
          </>
        )}
        <div ref={sentinel} className="h-px" />
      </div>
    </>
  );
}
