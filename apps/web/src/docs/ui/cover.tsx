import { Button, cn } from "@arture/ui";
import { ImagePlus } from "lucide-react";
import { type PointerEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { pictureUrl } from "../pictures";
import type { Page } from "../session";

export const useCover = (page: Page) =>
  useSyncExternalStore(page.subscribe, page.cover, page.cover);

// drag the picture up or down to choose the part that shows
export function Cover({ page, onChange }: { page: Page; onChange: () => void }) {
  const cover = useCover(page);
  const [at, setAt] = useState<string | null>(null);
  const [y, setY] = useState<number | null>(null);
  const image = useRef<HTMLImageElement>(null);
  const src = cover?.src;
  const url = cover?.url;
  useEffect(() => {
    let live = true;
    if (src) void pictureUrl(src, url).then((u) => live && setAt(u));
    return () => {
      live = false;
    };
  }, [src, url]);
  if (!cover) return null;
  const shown = y ?? cover.y;
  const drag = (e: PointerEvent) => {
    const el = image.current;
    if (!el || e.button) return;
    e.preventDefault();
    const spare = (el.naturalHeight / el.naturalWidth) * el.offsetWidth - el.offsetHeight;
    if (spare < 1) return;
    let now = cover.y;
    const move = (m: globalThis.PointerEvent) => {
      now = Math.max(0, Math.min(1, cover.y - (m.clientY - e.clientY) / spare));
      setY(now);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      page.setCover({ ...cover, y: now });
      setY(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return (
    <div className="doc-cover group relative h-[clamp(9rem,26vh,17rem)] bg-canvas">
      {at && (
        // biome-ignore lint/performance/noImgElement: a file kept in this browser
        <img
          ref={image}
          src={at}
          alt=""
          draggable={false}
          onPointerDown={drag}
          style={{ objectPosition: `50% ${shown * 100}%` }}
          className="size-full cursor-ns-resize touch-pan-y object-cover"
        />
      )}
      <div
        data-chrome
        className="absolute right-3 bottom-3 flex gap-1.5 opacity-0 transition-opacity duration-(--duration-fast) focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100"
      >
        <Button onClick={onChange}>Change cover</Button>
        <Button onClick={() => page.setCover(null)}>Remove</Button>
      </div>
    </div>
  );
}

export function AddCover({ page, onAdd }: { page: Page; onAdd: () => void }) {
  const cover = useCover(page);
  return (
    <div data-chrome className="flex h-8 items-end">
      {!cover && (
        <Button
          variant="ghost"
          onClick={onAdd}
          className={cn(
            "-ml-2.5 text-fg-subtle opacity-0 transition-opacity duration-(--duration-fast) focus-visible:opacity-100 group-hover/head:opacity-100",
          )}
        >
          <ImagePlus strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          Add cover
        </Button>
      )}
    </div>
  );
}
