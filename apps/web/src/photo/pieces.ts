// painted px by name, packed, on this device. the document holds only the names
let db: Promise<IDBDatabase> | undefined;
function open() {
  db ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("arture-photo", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("pieces");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return db;
}
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  const tx = (await open()).transaction("pieces", mode);
  return new Promise<T>((resolve, reject) => {
    const r = fn(tx.objectStore("pieces"));
    // a full disk is reported when the transaction ends, not by the request
    tx.oncomplete = () => resolve(r.result);
    tx.onabort = tx.onerror = () => reject(tx.error ?? r.error);
  });
}

type Bytes = Uint8Array<ArrayBuffer>;
const through = async (bytes: Bytes, by: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(by)).arrayBuffer());
const pack = (b: Bytes) => through(b, new CompressionStream("deflate-raw"));
const unpack = (b: Bytes) => through(b, new DecompressionStream("deflate-raw"));

async function readPiece(name: string) {
  const b = await run<Bytes | undefined>("readonly", (s) => s.get(name));
  return b ? unpack(b) : null;
}

// bytes of them, so that stepping back and forth need not wait
const KEPT = 120e6;
const LANES = 4;
const DAY = 86_400_000;
let count = 0;
const all = (id: string) => IDBKeyRange.bound(`${id}/`, `${id}/\uffff`);

// the painted px of one photo
export class PieceStore {
  private live = new Map<string, Bytes | null>();
  private held = 0;
  private asked = new Set<string>();
  private saving = new Map<string, Promise<unknown>>();
  private lanes: Promise<unknown>[] = [];
  constructor(
    private id: string,
    private arrived: () => void,
    private failed: () => void,
  ) {}

  // undefined while it is on its way, null when it is lost
  get = (name: string): Bytes | null | undefined => {
    const hit = this.live.get(name);
    if (hit !== undefined) {
      this.live.delete(name);
      this.live.set(name, hit);
      return hit;
    }
    if (!this.asked.has(name)) {
      this.asked.add(name);
      void readPiece(name)
        // another tab names a piece a moment before it has written it
        .then(async (b) => {
          if (b) return b;
          await new Promise((done) => setTimeout(done, 1500));
          return readPiece(name);
        })
        .catch(() => null)
        .then((b) => {
          this.asked.delete(name);
          this.keep(name, b);
          this.arrived();
        });
    }
    return undefined;
  };
  private keep(name: string, b: Bytes | null) {
    this.live.set(name, b);
    this.held += b?.length ?? 0;
    for (const [old, bytes] of this.live) {
      if (this.held <= KEPT) break;
      // nobody else has these yet
      if (this.saving.has(old)) continue;
      this.live.delete(old);
      this.held -= bytes?.length ?? 0;
    }
  }

  // there at once, and kept on the device soon after
  put(bytes: Bytes): string {
    const name = `${this.id}/${Date.now().toString(36)}-${(count++).toString(36)}`;
    // a few at a time: a file with many layers brings thousands at once
    const lane = count % LANES;
    const job = (this.lanes[lane] ?? Promise.resolve())
      .then(() => pack(bytes))
      .then((b) => run("readwrite", (s) => s.put(b, name)))
      .catch(() => this.failed())
      .finally(() => this.saving.delete(name));
    this.lanes[lane] = job;
    this.saving.set(name, job);
    this.keep(name, bytes);
    return name;
  }
  settled = () => Promise.all(this.saving.values());

  // what no layer uses any more. another tab may still want to step back to what is fresh
  async sweep(used: ReadonlySet<string>) {
    const old = Date.now() - DAY;
    for (const key of await run("readonly", (s) => s.getAllKeys(all(this.id)))) {
      const at = Number.parseInt(String(key).split("/")[1]!.split("-")[0]!, 36);
      if (!used.has(String(key)) && at < old) await run("readwrite", (s) => s.delete(key));
    }
  }
}

export const dropPieces = (id: string) => run("readwrite", (s) => s.delete(all(id)));
// the same px under names of another photo
export async function copyPieces(names: Iterable<string>, to: string) {
  const out = new Map<string, string>();
  for (const from of names) {
    const bytes = await run<Bytes | undefined>("readonly", (s) => s.get(from));
    const name = `${to}/${from.split("/")[1]}`;
    if (bytes) await run("readwrite", (s) => s.put(bytes, name));
    out.set(from, name);
  }
  return out;
}
