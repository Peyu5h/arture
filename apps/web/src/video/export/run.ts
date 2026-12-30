import type { Cut } from "@arture/video";
import type { ExportSize } from "@arture/video/export";
import { fallbackFiles, fontFiles } from "@/lib/font-catalogue";
import { FALLBACK_FAMILIES } from "@/lib/indic-fonts";
import { media } from "../media-store";
import { typeIn } from "../type-in";
import { type ExportFont, FromWorker, type ToWorker } from "./protocol";

export type Written = { ok: true; file: Blob } | { ok: false; error: string; cancelled?: boolean };
type Work = Exclude<ToWorker, { type: "cancel" }>;
type Made = { ok: true; work: Work } | { ok: false; error: string };

// runs an export in a worker, so the editor stays usable while it goes
export const runExport = (cut: Cut, size: ExportSize, onProgress: (part: number) => void) =>
  write("export-", onProgress, async (path) => {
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
  write("export-", onProgress, async (path) => {
    const files = await filesFor(cut);
    return files.ok ? { ok: true, work: { type: "sound", cut, files: files.files, path } } : files;
  });

// writes a part of a file back to front, from and to in its seconds
export const runBackward = (
  blob: Blob,
  part: { from: number; to: number },
  onProgress: (part: number) => void,
) =>
  write("backward-", onProgress, async (path) => ({
    ok: true,
    work: { type: "backward", blob, ...part, path },
  }));

function write(
  prefix: string,
  onProgress: (part: number) => void,
  make: (path: string) => Promise<Made>,
) {
  const worker = new Worker(new URL("./export.worker.ts", import.meta.url), { type: "module" });
  const send = (m: ToWorker) => worker.postMessage(m);
  let cancelled = false;

  const work = async (): Promise<Written> => {
    const path = `${prefix}${crypto.randomUUID()}.mp4`;
    const made = await make(path);
    if (!made.ok) return made;
    await clearOld(prefix);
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
    return { ok: true, file };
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
        if (!r.ok) await clearOld(prefix);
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

// the last one is kept until the next, since the browser may still be copying it out
async function clearOld(prefix: string) {
  const root = await navigator.storage?.getDirectory?.().catch(() => null);
  if (!root) return;
  for await (const name of root.keys())
    if (name.startsWith(prefix)) await root.removeEntry(name).catch(() => {});
}
