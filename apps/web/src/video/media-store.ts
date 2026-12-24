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

// files picked in this tab are used directly, before and whether or not the copy succeeds
const live = new Map<string, Blob>();

export const media = {
  async get(id: string): Promise<Blob | undefined> {
    const hit = live.get(id);
    if (hit) return hit;
    const stored = await run<Blob | undefined>("readonly", (s) => s.get(id));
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

// removes files no project uses any more; runs when a project opens, before anything can be undone
export async function sweep(openId: string, used: Iterable<string>) {
  const keep = new Set(used);
  for (const doc of localDocs.list()) {
    if (doc.kind !== "video" || doc.id === openId) continue;
    const ydoc = new Y.Doc();
    const stored = new IndexeddbPersistence(`arture:doc:${doc.id}`, ydoc);
    await stored.whenSynced;
    for (const m of nodesMap(ydoc).values()) {
      const a = Asset.safeParse(Object.fromEntries(m.entries()));
      if (a.success) keep.add(a.data.id);
    }
    await stored.destroy();
    ydoc.destroy();
  }
  const ids = await run<IDBValidKey[]>("readonly", (s) => s.getAllKeys());
  for (const id of ids)
    if (!keep.has(String(id)) && !live.has(String(id))) await run("readwrite", (s) => s.delete(id));
}
