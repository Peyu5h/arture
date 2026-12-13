// uploaded files kept in this browser so a design works before (or without) the cloud copy
export type LocalFile = {
  sha: string;
  blob: Blob;
  name: string;
  mime: string;
  bytes: number;
  width: number;
  height: number;
  // the subject's centre (0..1), for crops; files stored before it have none
  focus?: { x: number; y: number };
  createdAt: number;
  url?: string;
};

let db: Promise<IDBDatabase> | undefined;
function open() {
  db ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("arture-files", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files", { keyPath: "sha" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return db;
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  const s = (await open()).transaction("files", mode).objectStore("files");
  return new Promise<T>((resolve, reject) => {
    const r = fn(s);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

const listeners = new Set<() => void>();
const changed = () => {
  for (const l of listeners) l();
};

export const blobs = {
  get: (sha: string) => run<LocalFile | undefined>("readonly", (s) => s.get(sha)),
  all: async () =>
    (await run<LocalFile[]>("readonly", (s) => s.getAll())).sort(
      (a, b) => b.createdAt - a.createdAt,
    ),
  async put(f: LocalFile) {
    await run("readwrite", (s) => s.put(f));
    changed();
  },
  onChange(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export const LOCAL_PREFIX = "local:";
export const localRef = (sha: string) => LOCAL_PREFIX + sha;
