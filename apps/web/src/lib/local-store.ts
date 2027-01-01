import * as Y from "yjs";

// what became of the last change
export type Saving = "opening" | "unread" | "saved" | "saving" | "failed";

// rows after which the changes are folded into one
const TRIM = 500;
// a write that takes longer than this is worth a word
const SLOW = 400;
const LONGEST = 30_000;

const openOnes = new Map<string, LocalStore>();
const listeners = new Set<() => void>();
export const storeName = (id: string) => `arture:doc:${id}`;

// how the open files are doing, for the header
export const saving = {
  of: (id: string): Saving => openOnes.get(id)?.state ?? "opening",
  // out of room is the one cause a person can do something about
  full: (id: string) => (openOnes.get(id)?.error as Error | undefined)?.name === FULL,
  retry: (id: string) => void openOnes.get(id)?.write(),
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};
const FULL = "QuotaExceededError";

function connect(name: string) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open(name);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("updates", { autoIncrement: true });
      r.result.createObjectStore("custom");
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

// keeps a document on this device, in the shape y-indexeddb gave it, and in step with other tabs
// that have it open. unlike that, it knows whether a change was written, and tries again
export class LocalStore {
  state: Saving = "opening";
  error: unknown;
  // fails when the browser keeps nothing, or what it kept can not be read
  readonly whenSynced: Promise<void>;
  private db: IDBDatabase | null = null;
  private waiting: Uint8Array[] = [];
  private writing: Promise<void> | null = null;
  private rows = 0;
  private tries = 0;
  private again = 0;
  private tabs: BroadcastChannel;

  constructor(
    readonly id: string,
    private readonly ydoc: Y.Doc,
  ) {
    this.tabs = new BroadcastChannel(storeName(id));
    this.tabs.onmessage = (e: MessageEvent<Uint8Array>) => Y.applyUpdate(ydoc, e.data, this);
    ydoc.on("update", this.changed);
    window.addEventListener("beforeunload", this.warn);
    openOnes.set(id, this);
    this.whenSynced = this.load();
  }

  private async load() {
    try {
      this.db = await connect(storeName(this.id));
      // asks the browser not to clear files under pressure; it may say no
      void navigator.storage?.persist?.();
      const all = await this.run<Uint8Array[]>("updates", "readonly", (s) => s.getAll());
      this.rows = all.length;
      this.take(all);
    } catch (e) {
      this.become("unread", e);
      throw new Error("The browser could not read its storage. A private window can be the cause.");
    }
    this.become("saved");
    this.write();
  }

  private take(all: readonly Uint8Array[]) {
    const { ydoc } = this;
    ydoc.transact(() => {
      for (const u of all) Y.applyUpdate(ydoc, u, this);
    }, this);
  }

  private changed = (update: Uint8Array, origin: unknown) => {
    if (origin === this) return;
    this.waiting.push(update);
    this.tabs.postMessage(update);
    this.write();
  };

  // what comes in while it is writing goes together in the next one
  write() {
    if (this.state === "opening" || this.state === "unread" || this.writing || !this.waiting.length)
      return;
    clearTimeout(this.again);
    this.writing = this.writeAll().finally(() => {
      this.writing = null;
    });
  }

  private async writeAll() {
    const slow = window.setTimeout(() => this.become("saving"), SLOW);
    let some: Uint8Array[] = [];
    try {
      this.db ??= await connect(storeName(this.id));
      while (this.waiting.length) {
        some = this.waiting;
        this.waiting = [];
        const row = some.length > 1 ? Y.mergeUpdates(some) : some[0];
        await this.run("updates", "readwrite", (s) => s.add(row));
        some = [];
        this.rows++;
      }
      this.tries = 0;
      this.become("saved");
      if (this.rows > TRIM) window.setTimeout(() => this.trim(), SLOW);
    } catch (e) {
      this.waiting.unshift(...some);
      // a connection the browser dropped is made anew
      this.db?.close();
      this.db = null;
      const wait = Math.min(LONGEST, 1000 * 2 ** this.tries++);
      this.again = window.setTimeout(() => this.write(), wait);
      this.become("failed", e);
    } finally {
      clearTimeout(slow);
    }
  }

  // one row in place of many. another tab may have written some of them, so all are read first
  private trim() {
    this.rows = 0;
    const fold = (s: IDBObjectStore) => {
      const keys = s.getAllKeys();
      const all = s.getAll();
      all.onsuccess = () => {
        this.take(all.result);
        s.add(Y.encodeStateAsUpdate(this.ydoc));
        s.delete(IDBKeyRange.upperBound(keys.result.at(-1)));
      };
      return all;
    };
    // nothing is lost when this fails: the rows are still there
    void this.run("updates", "readwrite", fold, false).catch(() => {});
  }

  // small things kept beside the document
  get = (key: string) => this.run("custom", "readonly", (s) => s.get(key));
  set = (key: string, value: unknown) => this.run("custom", "readwrite", (s) => s.put(value, key));

  // done once it is on the disk, not when the browser has heard of it
  private run<T>(
    name: "updates" | "custom",
    mode: IDBTransactionMode,
    fn: (s: IDBObjectStore) => IDBRequest<T>,
    // nothing more is asked of it later on
    whole = true,
  ) {
    return new Promise<T>((resolve, reject) => {
      const t = this.db!.transaction(name, mode);
      const r = fn(t.objectStore(name));
      // a page that is left at once takes back what was not handed over yet
      if (whole) t.commit();
      t.oncomplete = () => resolve(r.result);
      t.onabort = () => reject(t.error ?? r.error);
    });
  }

  private become(state: Saving, error?: unknown) {
    if (state === this.state) return;
    this.state = state;
    this.error = error;
    for (const l of listeners) l();
  }

  private warn = (e: BeforeUnloadEvent) => {
    if (this.state === "saving" || this.state === "failed") e.preventDefault();
  };

  async destroy() {
    this.ydoc.off("update", this.changed);
    window.removeEventListener("beforeunload", this.warn);
    clearTimeout(this.again);
    if (openOnes.get(this.id) === this) openOnes.delete(this.id);
    this.tabs.close();
    await this.whenSynced.catch(() => {});
    await this.writing;
    this.db?.close();
  }
}
