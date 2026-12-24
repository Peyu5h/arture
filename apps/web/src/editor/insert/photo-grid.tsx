import { cn } from "@arture/ui";
import { useState } from "react";
import type { Photo } from "@/server/photos-schema";

const NAME = { unsplash: "Unsplash", pexels: "Pexels", pixabay: "Pixabay" } as const;
export const keyOf = (p: Photo) => `${p.provider}:${p.id}`;
// heights over width while a photo is on its way, so the wait looks like the result
const WAITING = [1.4, 0.7, 0.75, 1.3, 1, 1.45, 1.35, 0.8];

// each photo joins the shorter column and stays there, so loading more never moves a photo
function columns<T>(items: T[], tall: (t: T) => number) {
  const out = [0, 1].map(() => ({ h: 0, list: [] as T[] }));
  for (const t of items) {
    const c = out[0]!.h <= out[1]!.h ? out[0]! : out[1]!;
    c.list.push(t);
    c.h += tall(t);
  }
  return out.map((c) => c.list);
}

export function PhotoGrid({
  items,
  busy,
  loading,
  onPick,
  onBroken,
}: {
  items: Photo[];
  busy: string | null;
  loading: boolean;
  onPick: (p: Photo) => void;
  onBroken: (p: Photo) => void;
}) {
  const waiting = columns(loading ? WAITING : [], (h) => h);
  return (
    <div className="grid grid-cols-2 gap-2">
      {columns(items, (p) => p.h / p.w).map((list, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: two fixed columns
        <div key={i} className="space-y-2">
          {list.map((p) => (
            <Thumb key={keyOf(p)} p={p} busy={busy} onPick={onPick} onBroken={onBroken} />
          ))}
          {waiting[i]!.map((h) => (
            <span
              key={h}
              className="block animate-pulse rounded-sm bg-a-3"
              style={{ aspectRatio: `1 / ${h}` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function Thumb({
  p,
  busy,
  onPick,
  onBroken,
}: {
  p: Photo;
  busy: string | null;
  onPick: (p: Photo) => void;
  onBroken: (p: Photo) => void;
}) {
  const [ready, setReady] = useState(false);
  return (
    <figure className="group relative">
      <button
        type="button"
        aria-label={`Add photo by ${p.author}`}
        title={p.alt || undefined}
        disabled={busy !== null}
        onClick={() => onPick(p)}
        className={cn(
          "block w-full overflow-hidden rounded-sm bg-a-3 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
          busy === keyOf(p) && "animate-pulse",
        )}
        style={{ aspectRatio: `${p.w} / ${p.h}`, backgroundColor: p.color }}
      >
        {/* biome-ignore lint/performance/noImgElement: provider cdn thumbnails, already sized */}
        <img
          src={p.thumb}
          alt={p.alt}
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setReady(true)}
          onError={() => onBroken(p)}
          className={cn(
            "size-full object-cover transition-opacity duration-(--duration-base) active:opacity-90",
            !ready && "opacity-0",
          )}
        />
      </button>
      <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 truncate rounded-b-sm bg-black/55 px-1.5 py-1 text-[10px] text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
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
}
