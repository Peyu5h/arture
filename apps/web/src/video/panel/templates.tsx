import { Button } from "@arture/ui";
import { slotsOf, TEMPLATES, type VideoTemplate } from "@arture/video/library";
import { useMemo, useRef } from "react";
import { useLibrary } from "@/components/library/use-library";
import { addFiles } from "../add-media";
import type { Session } from "../session";
import { useSession } from "../use-session";
import { Shelf } from "./shelf";
import { addTemplate } from "./template";
import { filmOf } from "./template-film";
import { type Paint, TILE, Tile } from "./tile";

const GROUPS = ["Upright", "Wide and square"];
const ITEMS = TEMPLATES.map((t) => ({
  id: t.slug,
  name: t.title,
  about: `${t.about} ${t.tags.join(" ")}`,
  group: GROUPS[t.h > t.w ? 0 : 1]!,
  template: t,
}));

// found by what somebody wants to make, not only by the words on them
function useMeant(items: readonly (typeof ITEMS)[number][], query: string) {
  const found = useLibrary(query, "video", undefined)?.found ?? [];
  return found.flatMap((s) => items.find((i) => i.id === s.id) ?? []);
}

export function TemplatesPanel({ session }: { session: Session }) {
  return (
    <Shelf
      what="templates"
      items={ITEMS}
      groups={GROUPS}
      useHits={useMeant}
      empty="Try what it is for: a trip, a launch, a party."
      className="items-start"
      top={<Samples session={session} />}
    >
      {({ template }) => (
        <TemplateTile template={template} onAdd={() => addTemplate(session, template)} />
      )}
    </Shelf>
  );
}

// how many sample pictures are left, and a way to put one's own in their places
function Samples({ session }: { session: Session }) {
  useSession(session);
  const input = useRef<HTMLInputElement>(null);
  const left = slotsOf(session.tl).length;
  if (!left) return null;
  return (
    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
      <span role="status" className="text-fg-muted">
        {left === 1 ? "1 sample picture left" : `${left} sample pictures`}
      </span>
      <Button size="sm" onClick={() => input.current?.click()}>
        Use your own
      </Button>
      <input
        ref={input}
        type="file"
        multiple
        accept="video/*,image/*,.mkv,.mov"
        aria-label="Choose your own pictures"
        className="hidden"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          if (files.length) void addFiles(session, files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

const REST = -1;
function TemplateTile({ template: t, onAdd }: { template: VideoTemplate; onAdd: () => void }) {
  const size = { w: TILE.w, h: Math.round((TILE.w * t.h) / t.w) };
  const { paint, load } = useMemo(() => {
    const poster = new Image();
    let film: Awaited<ReturnType<typeof filmOf>> | undefined;
    let asked = false;
    const paint: Paint = (ctx, at) => {
      // its pictures are fetched once somebody wants to see it move
      if (at !== REST && !asked) {
        asked = true;
        void filmOf(t, TILE.w).then((f) => {
          film = f;
        });
      }
      if (at !== REST && film) film(ctx, at * t.seconds);
      else if (poster.complete && poster.naturalWidth)
        ctx.drawImage(poster, 0, 0, TILE.w, (TILE.w * t.h) / t.w);
    };
    const load = () => {
      poster.src = t.thumbnail;
      return poster.decode();
    };
    return { paint, load };
  }, [t]);
  return (
    <Tile
      name={t.title}
      about={t.about}
      paint={paint}
      seconds={t.seconds}
      rest={REST}
      size={size}
      load={load}
      onAdd={onAdd}
    >
      <span className="absolute right-1 bottom-1 rounded-xs bg-black/70 px-1 text-[10px] text-white tabular-nums leading-4">
        {t.seconds} s
      </span>
    </Tile>
  );
}
