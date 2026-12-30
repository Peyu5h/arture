import { nodesMap } from "@arture/engine";
import { Asset } from "@arture/video";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { localDocs } from "@/lib/local-docs";

// source files by fingerprint, kept on this device; the browser stores them on disk, not in memory
let db: Promise<IDBDatabase> | undefined;
function open() {
  db ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("arture-media", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return db;
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  const tx = (await open()).transaction("files", mode);
  return new Promise<T>((resolve, reject) => {
    const r = fn(tx.objectStore("files"));
    // a full disk is reported when the transaction ends, not by the request
    tx.oncomplete = () => resolve(r.result);
    tx.onabort = tx.onerror = () => reject(tx.error ?? r.error);
  });
}

// sounds and pictures that come with the editor are read from the site and need no copy
const OURS = /^arture:([a-z]+\/[a-z0-9-]+\.[a-z0-9]+)$/;
export const urlOf = (id: string) => {
  const path = OURS.exec(id)?.[1];
  return path && `/assets/${path}`;
};
async function ours(url: string) {
  const r = await fetch(url).catch(() => null);
  return r?.ok ? r.blob() : undefined;
}

// files picked in this tab are used directly, before and whether or not the copy succeeds
const live = new Map<string, Blob>();

export const media = {
  async get(id: string): Promise<Blob | undefined> {
    const hit = live.get(id);
    if (hit) return hit;
    const url = urlOf(id);
    const stored = url
      ? await ours(url)
      : await run<Blob | undefined>("readonly", (s) => s.get(id));
    if (stored) live.set(id, stored);
    return stored;
  },
  async put(id: string, file: Blob) {
    live.set(id, file);
    // asks the browser not to clear this under pressure; it may say no
    void navigator.storage?.persist?.();
    try {
      await run("readwrite", (s) => s.put(file, id));
      return { ok: true as const };
    } catch (e) {
      const full = e instanceof DOMException && e.name === "QuotaExceededError";
      return {
        ok: false as const,
        error: full
          ? "There is not enough space to keep a copy. It will work until you close this tab."
          : "A copy could not be kept. It will work until you close this tab.",
      };
    }
  },
};

const PIECE = 16 << 20;
// the same for a file made here. the browser would keep no more than a pointer to where it was
// written, and that is written over by the next one, so it is copied first
export async function keep(id: string, file: Blob) {
  const pieces: Blob[] = [];
  for (let at = 0; at < file.size; at += PIECE)
    pieces.push(new Blob([await file.slice(at, at + PIECE).arrayBuffer()]));
  return media.put(id, new Blob(pieces, { type: file.type }));
}

const DOC = "arture:doc:";

async function assetsOf(name: string) {
  const ydoc = new Y.Doc();
  const stored = new IndexeddbPersistence(name, ydoc);
  await stored.whenSynced;
  const ids: string[] = [];
  for (const m of nodesMap(ydoc).values()) {
    const a = Asset.safeParse(Object.fromEntries(m.entries()));
    if (a.success) ids.push(a.data.id);
  }
  await stored.destroy();
  ydoc.destroy();
  return ids;
}

// removes files no project uses any more; runs when a project opens, before anything can be undone.
// what counts is the documents that exist, never the list of them, which can fail to load
export async function sweep(openId: string, used: Iterable<string>) {
  // listed before the documents are read, so a file added meanwhile is left alone
  const left = new Set((await run("readonly", (s) => s.getAllKeys())).map(String));
  const keep = (ids: Iterable<string>) => {
    for (const id of ids) left.delete(id);
  };
  keep(used);
  keep(live.keys());
  if (!left.size || !indexedDB.databases) return;
  const videos = new Set(localDocs.list().flatMap((d) => (d.kind === "video" ? DOC + d.id : [])));
  const docs = (await indexedDB.databases())
    .flatMap((d) => (d.name?.startsWith(DOC) && d.name !== DOC + openId ? d.name : []))
    // the likely ones first, since most of the time nothing is left after them
    .sort((a, b) => Number(videos.has(b)) - Number(videos.has(a)));
  for (const name of docs) {
    if (!left.size) return;
    keep(await assetsOf(name));
  }
  for (const id of left) if (!live.has(id)) await run("readwrite", (s) => s.delete(id));
}
