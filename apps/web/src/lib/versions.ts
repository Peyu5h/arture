// a file as it was at some moment. how it was is kept apart, so a list of them is light
export type Version = {
  file: string;
  at: number;
  // how many changes it had seen, which tells two versions apart
  clock: number;
  name?: string;
  // a small picture of it
  thumb?: string;
};

const DAY = 86_400_000;
const MOST = 60;

let db: Promise<IDBDatabase> | undefined;
function open() {
  db ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("arture-versions", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("list", { keyPath: ["file", "at"] });
      r.result.createObjectStore("states");
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return db;
}

type Stores = { list: IDBObjectStore; states: IDBObjectStore };
// resolves once everything is on disk
async function run<T>(mode: IDBTransactionMode, fn: (s: Stores) => IDBRequest<T>) {
  const t = (await open()).transaction(["list", "states"], mode);
  return new Promise<T>((resolve, reject) => {
    const r = fn({ list: t.objectStore("list"), states: t.objectStore("states") });
    t.oncomplete = () => resolve(r.result);
    t.onabort = () => reject(t.error ?? r.error);
  });
}

const listeners = new Set<() => void>();
const changed = () => {
  for (const l of listeners) l();
};
const all = (file: string) => IDBKeyRange.bound([file], [file, []]);

// of those nobody named: every one of the last day, then the last one of each day for a month
export function outdated(list: readonly Version[], now = Date.now()) {
  const days = new Set<string>();
  let kept = 0;
  return [...list]
    .sort((a, b) => b.at - a.at)
    .filter((v) => {
      if (v.name) return false;
      const age = now - v.at;
      const day = new Date(v.at).toDateString();
      const keep = kept < MOST && (age < DAY || (age < DAY * 30 && !days.has(day)));
      days.add(day);
      if (keep) kept++;
      return !keep;
    });
}

export const versions = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  // the newest first
  list: async (file: string) =>
    (await run<Version[]>("readonly", (s) => s.list.getAll(all(file)))).reverse(),
  state: (v: Version) =>
    run<Uint8Array | undefined>("readonly", (s) => s.states.get([v.file, v.at])),
  async add(v: Version, state: Uint8Array) {
    const old = outdated([v, ...(await versions.list(v.file))]);
    await run("readwrite", (s) => {
      for (const { file, at } of old) {
        s.list.delete([file, at]);
        s.states.delete([file, at]);
      }
      s.states.put(state, [v.file, v.at]);
      return s.list.put(v);
    });
    changed();
  },
  // what is known of it besides how it was
  async note({ file, at }: Version, more: Pick<Version, "name" | "thumb">) {
    await run("readwrite", ({ list }) => {
      const r = list.get([file, at]) as IDBRequest<Version | undefined>;
      r.onsuccess = () => r.result && list.put({ ...r.result, ...more });
      return r;
    });
    changed();
  },
  async forget(file: string) {
    await run("readwrite", (s) => {
      s.states.delete(all(file));
      return s.list.delete(all(file));
    });
    changed();
  },
};
