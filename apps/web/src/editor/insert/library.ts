import {
  type Chunk,
  Chunk as ChunkSchema,
  type Entry,
  entries,
  Library,
  type SetInfo,
} from "@arture/assets";

const BASE = "/assets/library";
export type Lib = {
  all: Entry[];
  byId: Map<string, Entry>;
  sets: Map<string, SetInfo>;
};
let index: Promise<Lib> | null = null;
const chunks = new Map<string, Promise<Chunk>>();

// the index is fetched once per session and validated at the boundary
export function loadLibrary() {
  index ??= fetch(`${BASE}/index.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`library ${r.status}`))))
    .then((json) => {
      const lib = Library.parse(json);
      const all = entries(lib);
      return {
        all,
        byId: new Map(all.map((e) => [e.id, e])),
        sets: new Map(lib.sets.map((s) => [s.id, s])),
      };
    })
    .catch((e: unknown) => {
      index = null;
      throw e;
    });
  return index;
}

export function loadChunk(set: string, n: number) {
  const key = `${set}/${n}`;
  let hit = chunks.get(key);
  if (!hit) {
    hit = fetch(`${BASE}/icons/${key}.json`)
      .then((r) => r.json())
      .then((json) => ChunkSchema.parse(json));
    hit.catch(() => chunks.delete(key));
    chunks.set(key, hit);
  }
  return hit;
}

export const fileUrl = (e: Entry) =>
  e.photo ? `${BASE}/pictures/${e.set}/${e.name}.webp` : `${BASE}/svg/${e.set}/${e.name}.svg`;
// what a tile shows: a small copy of a picture, a drawing itself
export const smallUrl = (e: Entry) =>
  e.photo ? `${BASE}/small/${e.set}/${e.name}.webp` : fileUrl(e);
