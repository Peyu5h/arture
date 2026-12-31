import type { Cut } from "@arture/video";
import type { ExportSize } from "@arture/video/export";
import { fallbackFiles, fontFiles } from "@/lib/font-catalogue";
import { FALLBACK_FAMILIES } from "@/lib/indic-fonts";
import { media } from "../media-store";
import { typeIn } from "../type-in";
import { type ExportFont, FromWorker, type ToWorker } from "./protocol";

// `done` is called once a file has been copied to where it stays
export type Written =
  | { ok: true; file: Blob; done: () => void }
  | { ok: false; error: string; cancelled?: boolean };
type Work = Exclude<ToWorker, { type: "cancel" }>;
type Made = { ok: true; work: Work } | { ok: false; error: string };

// runs an export in a worker, so the editor stays usable while it goes
export const runExport = (cut: Cut, size: ExportSize, onProgress: (part: number) => void) =>
  write(onProgress, async (path) => {
    await clearOld();
    const files = await filesFor(cut);
    if (!files.ok) return files;
    const fonts = fontsFor(cut);
    const fallbacks = [...FALLBACK_FAMILIES];
    return {
      ok: true,
      work: { type: "start", cut, size, files: files.files, fonts, fallbacks, path },
    };
  });

export const runSound = (cut: Cut, onProgress: (part: number) => void) =>
  write(onProgress, async (path) => {
    await clearOld();
    const files = await filesFor(cut);
    return files.ok ? { ok: true, work: { type: "sound", cut, files: files.files, path } } : files;
  });

// writes a part of a file back to front, from and to in its seconds
export const runBackward = (
  blob: Blob,
  part: { from: number; to: number },
  onProgress: (part: number) => void,
) =>
  write(onProgress, async (path) => ({
    ok: true,
    work: { type: "backward", blob, ...part, path },
  }));

// writes a copy of a file without the noise in its sound
export const runClean = (blob: Blob, seconds: number, onProgress: (part: number) => void) =>
  write(onProgress, async (path) => ({
    ok: true,
    work: { type: "clean", blob, seconds, path },
  }));
export type Writing = ReturnType<typeof runClean>;

function write(onProgress: (part: number) => void, make: (path: string) => Promise<Made>) {
  const worker = new Worker(new URL("./export.worker.ts", import.meta.url), { type: "module" });
  const send = (m: ToWorker) => worker.postMessage(m);
  const path = `${PREFIX}${crypto.randomUUID()}`;
  let cancelled = false;

  const work = async (): Promise<Written> => {
    const made = await make(path);
    if (!made.ok) return made;
    if (cancelled) return { ok: false, error: "Cancelled", cancelled };
    const done = new Promise<Exclude<FromWorker, { type: "progress" }>>((resolve) => {
      worker.onmessage = (e: MessageEvent<unknown>) => {
        const m = FromWorker.parse(e.data);
        if (m.type === "progress") onProgress(m.done / m.total);
        else resolve(m);
      };
      worker.onerror = (e) => resolve({ type: "failed", error: e.message || "It stopped early." });
    });
    const type = made.work.type === "sound" ? "audio/wav" : "video/mp4";
    send(made.work);
    const m = await done;
    if (cancelled) return { ok: false, error: "Cancelled", cancelled };
    if (m.type === "failed") return { ok: false, error: m.error };
    const file = m.bytes ? new Blob([m.bytes], { type }) : await read(path, type);
    mine.add(path);
    return { ok: true, file, done: () => void remove(path) };
  };

  return {
    result: work()
      .catch(
        (e: unknown): Written => ({
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        }),
      )
      .then(async (r) => {
        worker.terminate();
        // half a file is of no use and may be large
        if (!r.ok) await remove(path);
        return r;
      }),
    cancel: () => {
      cancelled = true;
      send({ type: "cancel" });
    },
  };
}

async function filesFor(cut: Cut) {
  const files = new Map<string, Blob>();
  for (const c of cut.tracks.flatMap((t) => t.clips)) {
    if (!("asset" in c) || files.has(c.asset)) continue;
    const blob = await media.get(c.asset);
    if (!blob) {
      const name = cut.assets[c.asset]?.name ?? "A file";
      return { ok: false as const, error: `${name} is not on this device. Import it again.` };
    }
    files.set(c.asset, blob);
  }
  return { ok: true as const, files };
}

function fontsFor(cut: Cut): ExportFont[] {
  const out = new Map<string, ExportFont>();
  for (const c of typeIn(cut)) {
    const own = fontFiles(c.font, c.weight).map((f) => ({ ...f, family: c.font }));
    // the worker may be served from another address, so it is given whole urls
    for (const f of [...own, ...fallbackFiles(c.text)])
      out.set(`${f.family}|${f.url}`, { ...f, url: new URL(f.url, location.href).href });
  }
  return [...out.values()];
}

const read = async (path: string, type: string): Promise<Blob> => {
  const file = await (await (await navigator.storage.getDirectory()).getFileHandle(path)).getFile();
  return file.slice(0, file.size, type);
};

const PREFIX = "export-";
const DAY = 24 * 60 * 60 * 1000;
// exports this tab has finished. the last is kept until the next, since the browser may still be
// copying it out
const mine = new Set<string>();

const root = () => navigator.storage?.getDirectory?.().catch(() => null);
async function remove(path: string) {
  mine.delete(path);
  await (await root())?.removeEntry(path).catch(() => {});
}
// other tabs may be writing too, so of theirs only what was left behind long ago goes
async function clearOld() {
  for await (const [name, handle] of (await root())?.entries() ?? []) {
    if (!name.startsWith(PREFIX) || !(handle instanceof FileSystemFileHandle)) continue;
    const old = async () => Date.now() - (await handle.getFile()).lastModified > DAY;
    if (mine.has(name) || (await old().catch(() => false))) await remove(name);
  }
}
