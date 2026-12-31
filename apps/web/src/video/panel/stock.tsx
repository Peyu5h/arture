import { toast } from "@arture/ui";
import { useDeferredValue, useState } from "react";
import { keyOf, PhotoGrid } from "@/editor/insert/photo-grid";
import { searchPhotos } from "@/lib/stock";
import { searchClips } from "@/lib/stock-clips";
import type { Clip } from "@/server/clips-schema";
import type { Photo } from "@/server/photos-schema";
import { type Drop, place } from "../add-media";
import type { Session } from "../session";
import { clipFile, fetchStock, photoFile, type StockFile, shapeOf, titleOf } from "../stock-file";
import { useSession } from "../use-session";
import { SearchField } from "./shelf";
import { StockList } from "./stock-list";
import { VideoTile } from "./stock-video";
import { useResults } from "./use-results";

// brings a file onto this device and puts it on the timeline in one step
async function bring(session: Session, file: StockFile, to?: Partial<Drop>) {
  const at = { ...to, start: to?.start ?? session.player.frame };
  const r = await fetchStock(session, file);
  if (!r.ok) return void toast("That could not be added", { description: r.error });
  place(session, [r.asset], at, r.ops);
  session.found(r.asset.id);
}

export function StockPanel({ session, kind }: { session: Session; kind: "videos" | "photos" }) {
  useSession(session);
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim());
  return (
    <>
      <div className="shrink-0 border-border border-b px-3 pb-3">
        <SearchField what={kind} value={query} onChange={setQuery} />
      </div>
      {kind === "videos" ? <Videos session={session} q={q} /> : <Photos session={session} q={q} />}
    </>
  );
}

const FACING = { wide: "16 / 9", tall: "9 / 16", square: "1" } as const;
function Videos({ session, q }: { session: Session; q: string }) {
  const shape = shapeOf(session.tl.store.project);
  const r = useResults<Clip>(
    q,
    (c) => `${c.provider}:${c.id}`,
    // few are square, and wide ones are easily cut to it
    async (q, page, signal) => {
      const got = await searchClips(q, page, shape === "square" ? "wide" : shape, signal);
      return { items: got.clips, failed: got.errors.length > 0, missing: got.missing.length === 2 };
    },
  );
  const add = (c: Clip, to?: Partial<Drop>) =>
    void bring(session, clipFile(c, session.tl.store.project), to);
  return (
    <StockList what="videos" from={["pexels", "pixabay"]} empty={!r.items.length} {...r}>
      <ul className="grid grid-cols-2 gap-2">
        {r.items.map((c) => (
          <li key={`${c.provider}:${c.id}`}>
            <VideoTile
              clip={c}
              ratio={FACING[shape]}
              busy={session.importing.has(`${titleOf(c)}.mp4`)}
              fps={session.tl.store.project.fps}
              onAdd={(to) => add(c, to)}
            />
          </li>
        ))}
        {r.state === "loading" &&
          [0, 1, 2, 3, 4, 5].map((i) => (
            <li key={i}>
              <span
                className="block animate-pulse rounded-sm bg-surface-hover"
                style={{ aspectRatio: FACING[shape] }}
              />
            </li>
          ))}
      </ul>
    </StockList>
  );
}

function Photos({ session, q }: { session: Session; q: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const r = useResults<Photo>(q, keyOf, async (q, page, signal) => {
    const got = await searchPhotos(q, page, signal, shapeOf(session.tl.store.project));
    return { items: got.photos, failed: got.errors.length > 0, missing: got.missing.length === 3 };
  });
  const add = async (p: Photo) => {
    setBusy(keyOf(p));
    await bring(session, photoFile(p));
    setBusy(null);
  };
  return (
    <StockList
      what="photos"
      from={["unsplash", "pexels", "pixabay"]}
      empty={!r.items.length}
      {...r}
    >
      <PhotoGrid
        items={r.items}
        busy={busy}
        loading={r.state === "loading"}
        onPick={add}
        onBroken={r.drop}
      />
    </StockList>
  );
}
