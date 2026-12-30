import { type Engine, Journal, type Step } from "@arture/engine";

const KEY = "requests";

// in the document's own database, so it goes when the document does; the connection is not
// held open, which would keep that database from being deleted
async function run<T>(
  docId: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open(`arture:doc:${docId}`);
    // not there: a deleted document must not come back as an empty one
    r.onupgradeneeded = () => r.transaction?.abort();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const t = db.transaction("custom", mode);
      const r = fn(t.objectStore("custom"));
      t.oncomplete = () => resolve(r.result);
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

const open = new WeakMap<Engine, { journal: Journal; ready: Promise<void> }>();

// one per open design, and it goes on while the panel is shut
export function journalOf(engine: Engine, docId: string) {
  const had = open.get(engine);
  if (had) return had;
  const journal = new Journal(engine);
  let saving = false;
  const save = async () => {
    if (saving) return;
    saving = true;
    // the rest of the change that is being drawn goes in the same write
    await Promise.resolve();
    saving = false;
    await run(docId, "readwrite", (s) => s.put(journal.steps, KEY)).catch(() => {});
  };
  const ready = run<Step[] | undefined>(docId, "readonly", (s) => s.get(KEY))
    .catch(() => undefined)
    .then((kept) => {
      journal.load(kept ?? []);
      journal.onChange = () => void save();
      // asked for before this was read
      if (journal.steps.length > (kept?.length ?? 0)) void save();
    });
  const entry = { journal, ready };
  open.set(engine, entry);
  return entry;
}
