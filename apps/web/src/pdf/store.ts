// the files a pdf document is made of, by their hash, on this device and nowhere else
let db: Promise<IDBDatabase> | undefined;
function open() {
  db ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("arture-pdf", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  // asked for again the next time
  db.catch(() => {
    db = undefined;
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

const hex = (b: ArrayBuffer) =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const all = (doc: string) => IDBKeyRange.bound(`${doc}/`, `${doc}/\uffff`);

export const readFile = (doc: string, name: string) =>
  run<Blob | undefined>("readonly", (s) => s.get(`${doc}/${name}`));

// its name from then on
export async function keepFile(doc: string, file: Blob) {
  const name = hex(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
  await run("readwrite", (s) => s.put(file, `${doc}/${name}`));
  return name;
}

export const dropFiles = (doc: string) => run("readwrite", (s) => s.delete(all(doc)));

export async function copyFiles(from: string, to: string) {
  for (const key of await run("readonly", (s) => s.getAllKeys(all(from)))) {
    const name = String(key).slice(from.length + 1);
    const file = await readFile(from, name);
    if (file) await run("readwrite", (s) => s.put(file, `${to}/${name}`));
  }
}
