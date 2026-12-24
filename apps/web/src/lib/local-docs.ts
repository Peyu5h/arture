import { z } from "zod";

// on-device document index until the workspace api lands; replaced by server data later
const Entry = z.object({
  id: z.string(),
  title: z.string(),
  w: z.number(),
  h: z.number(),
  updatedAt: z.number(),
  starred: z.boolean().default(false),
  template: z.string().optional(),
  // nothing on it yet
  blank: z.literal(true).optional(),
  // absent for a design
  kind: z.literal("video").optional(),
  // the agent has worked on it, so there is a conversation to load
  chat: z.literal(true).optional(),
  // the finished example it began as: the layers by their names, the turns played and where
  showcase: z
    .object({
      id: z.string(),
      names: z.record(z.string(), z.string()),
      turns: z.array(z.object({ id: z.string(), n: z.number(), at: z.number() })),
    })
    .optional(),
  // imported images waiting to become the first pages on first open
  images: z.array(z.object({ sha: z.string(), w: z.number(), h: z.number() })).optional(),
});
export type LocalDoc = z.infer<typeof Entry>;
export const docHref = (d: Pick<LocalDoc, "id" | "kind">) =>
  `/app/${d.kind === "video" ? "v" : "d"}/${d.id}`;

export const KEY = "arture:docs";
const THUMB = "arture:thumb:";
const listeners = new Set<() => void>();
let cache: LocalDoc[] | null = null;
const NONE: LocalDoc[] = [];

function read(): LocalDoc[] {
  if (cache) return cache;
  try {
    cache = z.array(Entry).parse(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
  } catch {
    cache = [];
  }
  return cache;
}

function write(docs: LocalDoc[]) {
  cache = [...docs].sort((a, b) => b.updatedAt - a.updatedAt);
  localStorage.setItem(KEY, JSON.stringify(cache));
  for (const l of listeners) l();
}

export const UNTITLED = "Untitled design";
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
  update(id: string, patch: Partial<Omit<LocalDoc, "id">>) {
    const docs = read();
    const doc = docs.find((d) => d.id === id);
    if (doc) write(docs.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: Date.now() } : d)));
  },
  // a name somebody chose stays
  name(id: string, title: string) {
    if (localDocs.get(id)?.title === UNTITLED) localDocs.update(id, { title });
  },
  ensure(id: string, w: number, h: number, empty: boolean) {
    if (read().some((d) => d.id === id)) return;
    const doc = { id, title: UNTITLED, w, h, updatedAt: Date.now(), starred: false };
    write([{ ...doc, ...(empty && { blank: true }) }, ...read()]);
  },
  star(id: string, starred: boolean) {
    write(read().map((d) => (d.id === id ? { ...d, starred } : d)));
  },
  remove(id: string) {
    write(read().filter((d) => d.id !== id));
    localStorage.removeItem(THUMB + id);
    indexedDB.deleteDatabase(`arture:doc:${id}`);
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
