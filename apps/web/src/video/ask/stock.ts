import { EACH, FindStock } from "@arture/ai-client/video";
import { load, sheet } from "@/editor/ask/sheet";
import { searchPhotos } from "@/lib/stock";
import { searchClips } from "@/lib/stock-clips";
import type { Session } from "../session";
import { clipFile, fetchStock, photoFile, type StockFile, shapeOf } from "../stock-file";
import { soon } from "./host";

type Found = { id: string; about: string; seconds?: number; thumb: string; file: StockFile };
const WAIT = 8000;
// what the agent has been shown, by the ids it uses them under
const shown = new Map<string, StockFile>();

async function search(session: Session, of: string, kind: "photo" | "clip"): Promise<Found[]> {
  const { project } = session.tl.store;
  const shape = shapeOf(project);
  if (kind === "photo") {
    const { photos } = await searchPhotos(of, 1, AbortSignal.timeout(WAIT), shape);
    return photos.map((p) => ({
      id: `photo:${p.provider}-${p.id}`,
      about: p.alt,
      thumb: p.thumb,
      file: photoFile(p),
    }));
  }
  // few are square, and wide ones are easily cut to it
  const { clips } = await searchClips(
    of,
    1,
    shape === "square" ? "wide" : shape,
    AbortSignal.timeout(WAIT),
  );
  return clips.map((c) => ({
    id: `clip:${c.provider}-${c.id}`,
    about: c.alt,
    seconds: Math.round(c.seconds),
    thumb: c.thumb,
    file: clipFile(c, project),
  }));
}

// a few pictures for each shot, on one sheet
export async function findStock(session: Session, input: unknown) {
  const asked = FindStock.safeParse(input);
  if (!asked.success) return { ok: false as const, error: asked.error.message };
  const all = await Promise.all(
    asked.data.shots.map(({ of, kind }) => search(session, of, kind).catch(() => [])),
  );
  const had = new Set<string>();
  const picked = all.map((found) => {
    const own = found.filter((f) => !had.has(f.id)).slice(0, EACH);
    for (const f of own) had.add(f.id);
    return own;
  });
  // one that cannot be drawn here could not be exported either
  const drawn = await Promise.all(
    picked.map((own) =>
      Promise.all(
        own.map(async (f) => {
          const img = await soon(load(f.thumb), 6000);
          return img ? [{ ...f, img }] : [];
        }),
      ).then((x) => x.flat()),
    ),
  );
  const flat = drawn.flatMap((own, i) => own.map((f) => ({ ...f, shot: asked.data.shots[i]!.of })));
  if (!flat.length)
    return { ok: false as const, error: "nothing was found; try plainer words, or do without" };
  for (const f of flat) shown.set(f.id, f.file);
  const none = asked.data.shots.flatMap((s, i) => (drawn[i]!.length ? [] : [s.of]));
  return {
    ok: true as const,
    photos: flat.map(({ id, about, seconds, shot }, i) => ({
      n: i + 1,
      id,
      shot,
      about: about.slice(0, 80),
      ...(seconds && { seconds }),
    })),
    ...(none.length && { none }),
    image: sheet(
      flat.map((f) => f.img),
      EACH * 2,
      220,
    ).toDataURL("image/jpeg", 0.8),
    thumbs: flat.map((f) => f.thumb),
  };
}

const ID = /"((?:photo|clip):[a-z]+-[\w-]+)"/g;
// fetches the stock an edit uses, and puts the project's own ids in its place
export async function withStock(session: Session, input: unknown) {
  const text = JSON.stringify(input) ?? "";
  const ids = [...new Set([...text.matchAll(ID)].map((m) => m[1]!))];
  if (!ids.length) return { ok: true as const, input };
  const own = new Map<string, string>();
  const failed = await Promise.all(
    ids.map(async (id) => {
      const file = shown.get(id);
      if (!file) return [`there is no "${id}"; find_stock gives the ids`];
      const r = await fetchStock(session, file);
      if (!r.ok) return [`${id} could not be fetched; use another`];
      if (r.ops.length) session.apply("Import", r.ops);
      own.set(id, r.asset.id);
      return [];
    }),
  );
  if (failed.flat().length) return { ok: false as const, error: failed.flat().join("; ") };
  return {
    ok: true as const,
    input: JSON.parse(text.replace(ID, (all, id) => (own.has(id) ? `"${own.get(id)}"` : all))),
  };
}
