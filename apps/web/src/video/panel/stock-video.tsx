import { cn } from "@arture/ui";
import { clock } from "@arture/video";
import { useEffect, useState } from "react";
import type { Clip } from "@/server/clips-schema";
import type { Drop } from "../add-media";
import { draggable } from "./carry";

export const FROM = { pexels: "Pexels", pixabay: "Pixabay", unsplash: "Unsplash" } as const;

export const titleOf = (c: Clip) => {
  const words = c.alt.split(",").slice(0, 2).join(" ").replace(/\s+/g, " ").trim();
  return `${words[0]?.toUpperCase() ?? ""}${words.slice(1, 48)}` || `Video ${c.id}`;
};

export function VideoTile({
  clip: c,
  ratio,
  busy,
  fps,
  onAdd,
}: {
  clip: Clip;
  ratio: string;
  busy: boolean;
  fps: number;
  onAdd: (to?: Partial<Drop>) => void;
}) {
  // the film is only fetched for a tile somebody stops at
  const [near, setNear] = useState(false);
  const [plays, setPlays] = useState(false);
  useEffect(() => {
    if (!near) return setPlays(false);
    const t = setTimeout(() => setPlays(true), 180);
    return () => clearTimeout(t);
  }, [near]);
  const [here, gone] = [() => setNear(true), () => setNear(false)];
  return (
    <figure
      className="group relative overflow-hidden rounded-sm bg-surface-active"
      style={{ aspectRatio: ratio }}
      onPointerEnter={here}
      onPointerLeave={gone}
    >
      <button
        type="button"
        data-tile
        aria-label={`Add video, ${titleOf(c)}, ${clock(c.seconds)}`}
        aria-busy={busy}
        disabled={busy}
        onClick={() => onAdd()}
        onFocus={here}
        onBlur={gone}
        {...draggable(() => ({ kind: "visual", dur: Math.round(c.seconds * fps), drop: onAdd }))}
        className="block size-full rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
      >
        {/* biome-ignore lint/performance/noImgElement: a small picture from the source */}
        <img
          src={c.thumb}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="size-full object-cover"
        />
        {plays && (
          <video
            src={c.preview}
            muted
            loop
            autoPlay
            playsInline
            aria-hidden
            className="pointer-events-none absolute inset-0 size-full object-cover"
          />
        )}
        <span
          className={cn(
            "absolute top-1 right-1 rounded-[3px] bg-black/60 px-1 text-[10px] text-white leading-4 tabular-nums",
            busy && "animate-pulse",
          )}
        >
          {busy ? "Adding" : clock(c.seconds)}
        </span>
      </button>
      <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-black/55 px-1.5 py-1 text-[10px] text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        <a
          className="pointer-events-auto underline-offset-2 hover:underline"
          href={c.page}
          target="_blank"
          rel="noreferrer"
        >
          {c.author}
        </a>{" "}
        on {FROM[c.provider]}
      </figcaption>
    </figure>
  );
}
