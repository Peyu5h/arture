import { toast } from "@arture/ui";
import type { Asset } from "@arture/video";
import { type ReactNode, useDeferredValue, useState } from "react";
import { keyOf, PhotoGrid } from "@/editor/insert/photo-grid";
import { searchPhotos } from "@/lib/stock";
import { fetchClip, fileFor, searchClips } from "@/lib/stock-clips";
import type { Clip } from "@/server/clips-schema";
import type { Photo } from "@/server/photos-schema";
import { type Drop, place, read } from "../add-media";
import type { Session } from "../session";
import { useSession } from "../use-session";
import { byArrows, Nothing, SearchField } from "./shelf";
import { FROM, titleOf, VideoTile } from "./stock-video";
import { useResults } from "./use-results";

type Credit = NonNullable<Asset["credit"]>;
const HOME = {
  pexels: "https://www.pexels.com",
  pixabay: "https://pixabay.com",
  unsplash: "https://unsplash.com",
} as const;

// brings a file onto this device and puts it on the timeline in one step
async function bring(
  session: Session,
  o: { name: string; credit: Credit; get: () => Promise<Blob>; type: string },
  to?: Partial<Drop>,
) {
  const at = { ...to, start: to?.start ?? session.player.frame };
  session.importing.add(o.name);
  session.changed();
  try {
    const r = await read(session, new File([await o.get()], o.name, { type: o.type }), {
      credit: o.credit,
    });
    if (!r.ok) return void toast("That could not be added", { description: r.error });
    place(session, [r.asset], at, r.ops);
    session.found(r.asset.id);
  } catch {
    toast("That could not be fetched", { description: "Check your connection and try again." });
  } finally {
    session.importing.delete(o.name);
    session.changed();
  }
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

function List({
  what,
  from,
  state,
  q,
  empty,
  sentinel,
  children,
}: Pick<ReturnType<typeof useResults>, "state" | "q" | "sentinel"> & {
  what: string;
  from: readonly (keyof typeof FROM)[];
  empty: boolean;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: arrows between the buttons in it
    <div
      aria-busy={state === "loading"}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3"
      onKeyDown={byArrows}
    >
      {state === "missing" ? (
        <Nothing title={`Stock ${what} are not connected yet`}>
          This server has no keys for {from.map((f) => FROM[f]).join(" or ")}.
        </Nothing>
      ) : state === "error" && empty ? (
        <div role="alert">
          <Nothing title={`The ${what} did not load`}>Try again in a minute.</Nothing>
        </div>
      ) : state === "end" && empty ? (
        <Nothing title={`No ${what} for “${q}”`}>Name what is in it in one or two words.</Nothing>
      ) : (
        <>
          <h3 className="pb-1.5 text-fg-subtle text-xs">{q ? "Best matches" : "For today"}</h3>
          {children}
          <p className="py-3 text-center text-[11px] text-fg-subtle">
            {what === "videos" ? "Videos" : "Photos"} from{" "}
            {from.map((f, i) => (
              <span key={f}>
                {i > 0 && (i === from.length - 1 ? " and " : ", ")}
                <a
                  href={HOME[f]}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2 hover:text-fg"
                >
                  {FROM[f]}
                </a>
              </span>
            ))}
          </p>
        </>
      )}
      <div ref={sentinel} className="h-px" />
    </div>
  );
}

const shapeOf = (session: Session) => {
  const { w, h } = session.tl.store.project;
  return w / h > 1.15 ? "wide" : w / h < 0.87 ? "tall" : "square";
};

const FACING = { wide: "16 / 9", tall: "9 / 16", square: "1" } as const;
function Videos({ session, q }: { session: Session; q: string }) {
  const shape = shapeOf(session);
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
    void bring(
      session,
      {
        name: `${titleOf(c)}.mp4`,
        type: "video/mp4",
        credit: { name: c.author, url: c.page, from: FROM[c.provider] },
        get: () => fetchClip(fileFor(c.files, session.tl.store.project).url),
      },
      to,
    );
  return (
    <List what="videos" from={["pexels", "pixabay"]} empty={!r.items.length} {...r}>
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
    </List>
  );
}

function Photos({ session, q }: { session: Session; q: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const r = useResults<Photo>(q, keyOf, async (q, page, signal) => {
    const got = await searchPhotos(q, page, signal, shapeOf(session));
    return { items: got.photos, failed: got.errors.length > 0, missing: got.missing.length === 3 };
  });
  const add = async (p: Photo) => {
    setBusy(keyOf(p));
    // large enough for a full hd frame, where the size can be asked for
    const url = p.full.replace(/([?&]w=)1080\b/, "$12160");
    if (p.track)
      void fetch("/api/clips/used", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ track: p.track }),
      }).catch(() => {});
    await bring(session, {
      name: `Photo by ${p.author}.jpg`,
      type: "image/jpeg",
      credit: { name: p.author, url: p.authorUrl, from: FROM[p.provider] },
      get: async () => {
        const got = await fetch(url);
        if (!got.ok) throw new Error(`photo ${got.status}`);
        return got.blob();
      },
    });
    setBusy(null);
  };
  return (
    <List what="photos" from={["unsplash", "pexels", "pixabay"]} empty={!r.items.length} {...r}>
      <PhotoGrid
        items={r.items}
        busy={busy}
        loading={r.state === "loading"}
        onPick={add}
        onBroken={r.drop}
      />
    </List>
  );
}
