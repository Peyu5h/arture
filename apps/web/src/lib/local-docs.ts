// the small build of zod: this runs before anything can be shown
import * as z from "zod/mini";

// margin is the part of the page left free round a picture that lies whole on it
const Picture = z.object({
  sha: z.string(),
  w: z.number(),
  h: z.number(),
  margin: z.optional(z.number()),
});
// on-device document index until the workspace api lands; replaced by server data later
const Entry = z.object({
  id: z.string(),
  title: z.string(),
  w: z.number(),
  h: z.number(),
  updatedAt: z.number(),
  starred: z._default(z.boolean(), false),
  template: z.optional(z.string()),
  // nothing on it yet
  blank: z.optional(z.literal(true)),
  // absent for a design
  kind: z.optional(z.enum(["video", "doc", "photo"])),
  // the picture in a design that a photo was opened from, as it was last put there
  from: z.optional(z.object({ design: z.string(), node: z.string(), asset: z.string() })),
  // the document this one is kept under
  parent: z.optional(z.string()),
  // the agent has worked on it, so there is a conversation to load
  chat: z.optional(z.literal(true)),
  // the finished example it began as: the layers by their names, the turns played and where
  showcase: z.optional(
    z.object({
      id: z.string(),
      names: z.record(z.string(), z.string()),
      turns: z.array(z.object({ id: z.string(), n: z.number(), at: z.number() })),
    }),
  ),
  // imported images waiting to become the first pages on first open
  images: z.optional(z.array(Picture)),
  // upright slides, which would otherwise be a story with pages one under another
  deck: z.optional(z.literal(true)),
});
export type LocalDoc = z.infer<typeof Entry>;
const PLACES = { video: "v", doc: "w", photo: "p" };
export const docHref = (d: Pick<LocalDoc, "id" | "kind">) =>
  `/app/${d.kind ? PLACES[d.kind] : "d"}/${d.id}`;
// what the lists say next to a name
export const sizeLabel = (d: Pick<LocalDoc, "kind" | "w" | "h">) =>
  d.kind === "video" ? "Video" : d.kind === "doc" ? "Document" : `${d.w} × ${d.h}`;

export const KEY = "arture:docs";
const THUMB = "arture:thumb:";
const listeners = new Set<() => void>();
let cache: LocalDoc[] | null = null;
const NONE: LocalDoc[] = [];

// entries a newer version wrote, kept as they are: a tab may be older than the list it reads
let strange: unknown[] = [];

function read(): LocalDoc[] {
  if (cache) return cache;
  let list: unknown;
  try {
    list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {}
  const all = (Array.isArray(list) ? list : []).map((d) => [d, Entry.safeParse(d)] as const);
  strange = all.flatMap(([d, r]) => (r.success ? [] : [d]));
  cache = all.flatMap(([, r]) => (r.success ? [r.data] : []));
  return cache;
}

// when the browser is full the oldest pictures go, since they can be drawn again
function keep(docs: LocalDoc[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...docs, ...strange]));
  } catch (e) {
    const old = docs.findLast((d) => localStorage.getItem(THUMB + d.id));
    if (!old) throw e;
    localStorage.removeItem(THUMB + old.id);
    keep(docs);
  }
}

function write(docs: LocalDoc[]) {
  cache = [...docs].sort((a, b) => b.updatedAt - a.updatedAt);
  keep(cache);
  for (const l of listeners) l();
}

export const UNTITLED = "Untitled design";
export const UNTITLED_DOC = "Untitled document";
export const localDocs = {
  subscribe(l: () => void) {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY && !e.key?.startsWith(THUMB)) return;
      cache = null;
      l();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  },
  list: read,
  serverList: () => NONE,
  get: (id: string) => read().find((d) => d.id === id),
  create(w: number, h: number, title = UNTITLED, template?: string, images?: LocalDoc["images"]) {
    const doc: LocalDoc = {
      id: crypto.randomUUID(),
      title,
      w,
      h,
      updatedAt: Date.now(),
      starred: false,
      ...(template && { template }),
      ...(images && { images }),
      ...(!template && !images && { blank: true }),
    };
    write([doc, ...read()]);
    return doc;
  },
  createVideo(from: Partial<LocalDoc> = {}) {
    const doc: LocalDoc = {
      id: crypto.randomUUID(),
      title: "Untitled video",
      w: 1920,
      h: 1080,
      ...from,
      updatedAt: Date.now(),
      starred: false,
      kind: "video",
    };
    write([doc, ...read()]);
    return doc;
  },
  createDoc(from: Partial<LocalDoc> = {}) {
    const doc: LocalDoc = {
      id: crypto.randomUUID(),
      title: UNTITLED_DOC,
      blank: true,
      ...from,
      w: 794,
      h: 1024,
      updatedAt: Date.now(),
      starred: false,
      kind: "doc",
    };
    write([doc, ...read()]);
    return doc;
  },
  createPhoto(from: Pick<LocalDoc, "w" | "h"> & Partial<LocalDoc>) {
    const doc: LocalDoc = {
      id: crypto.randomUUID(),
      title: "Untitled photo",
      ...from,
      updatedAt: Date.now(),
      starred: false,
      kind: "photo",
    };
    write([doc, ...read()]);
    return doc;
  },
  update(id: string, patch: Partial<Omit<LocalDoc, "id">>) {
    const docs = read();
    const doc = docs.find((d) => d.id === id);
    if (doc) write(docs.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: Date.now() } : d)));
  },
  // a name somebody chose stays
  name(id: string, title: string) {
    if (/^Untitled (design|photo)$/.test(localDocs.get(id)?.title ?? ""))
      localDocs.update(id, { title });
  },
  ensure(id: string, w: number, h: number, empty: boolean) {
    if (read().some((d) => d.id === id)) return;
    const doc = { id, title: UNTITLED, w, h, updatedAt: Date.now(), starred: false };
    write([{ ...doc, ...(empty && { blank: true }) }, ...read()]);
  },
  star(id: string, starred: boolean) {
    write(read().map((d) => (d.id === id ? { ...d, starred } : d)));
  },
  // under another document, or on its own
  move(id: string, parent: string | undefined) {
    write(read().map((d) => (d.id === id ? { ...d, parent } : d)));
  },
  // what was kept under it moves up in its place
  remove(id: string) {
    const { parent, kind } = localDocs.get(id) ?? {};
    // what was painted on a photo is kept beside its document
    if (kind === "photo") void import("@/photo/pieces").then((m) => m.dropPieces(id));
    const rest = read().filter((d) => d.id !== id);
    write(rest.map((d) => (d.parent === id ? { ...d, parent } : d)));
    localStorage.removeItem(THUMB + id);
    indexedDB.deleteDatabase(`arture:doc:${id}`);
    void import("./versions").then(({ versions }) => versions.forget(id)).catch(() => {});
  },
  thumb: (id: string) => localStorage.getItem(THUMB + id),
  setThumb(id: string, url: string) {
    try {
      localStorage.setItem(THUMB + id, url);
    } catch {
      // quota: thumbnails are a cache, skip
    }
  },
};
