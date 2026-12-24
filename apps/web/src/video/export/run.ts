import type { Cut } from "@arture/video";
import type { ExportSize } from "@arture/video/export";
import { fallbackFiles, fontFiles } from "@/lib/font-catalogue";
import { FALLBACK_FAMILIES } from "@/lib/indic-fonts";
import { media } from "../media-store";
import { type ExportFont, FromWorker, type ToWorker } from "./protocol";

export type Exported =
  | { ok: true; file: Blob; video: string; audio: string | null }
  | { ok: false; error: string; cancelled?: boolean };

const PREFIX = "export-";

// runs an export in a worker, so the editor stays usable while it goes
export function runExport(cut: Cut, size: ExportSize, onProgress: (part: number) => void) {
  const worker = new Worker(new URL("./export.worker.ts", import.meta.url), { type: "module" });
  const send = (m: ToWorker) => worker.postMessage(m);
  let cancelled = false;

  const work = async (): Promise<Exported> => {
    const files = await filesFor(cut);
    if (!files.ok) return files;
    await clearOld();
    if (cancelled) return { ok: false, error: "Cancelled", cancelled };
    const path = `${PREFIX}${crypto.randomUUID()}.mp4`;
    const done = new Promise<Exclude<FromWorker, { type: "progress" }>>((resolve) => {
      worker.onmessage = (e: MessageEvent<unknown>) => {
        const m = FromWorker.parse(e.data);
        if (m.type === "progress") onProgress(m.done / m.total);
        else resolve(m);
      };
      worker.onerror = (e) => resolve({ type: "failed", error: e.message || "It stopped early." });
    });
    send({
      type: "start",
      cut,
      size,
      files: files.files,
      fonts: fontsFor(cut),
      fallbacks: [...FALLBACK_FAMILIES],
      path,
    });
    const m = await done;
    if (cancelled) return { ok: false, error: "Cancelled", cancelled };
    if (m.type === "failed") return { ok: false, error: m.error };
    const file = m.bytes ? new Blob([m.bytes], { type: "video/mp4" }) : await read(path);
    return { ok: true, file, video: m.video, audio: m.audio };
  };

  return {
    result: work()
      .catch(
        (e: unknown): Exported => ({
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        }),
      )
      .then(async (r) => {
        worker.terminate();
        // half a file is of no use and may be large
        if (!r.ok) await clearOld();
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
  for (const c of cut.tracks.flatMap((t) => t.clips)) {
    if (c.type !== "text") continue;
    const own = fontFiles(c.font, c.weight).map((f) => ({ ...f, family: c.font }));
    // the worker may be served from another address, so it is given whole urls
    for (const f of [...own, ...fallbackFiles(c.text)])
      out.set(`${f.family}|${f.url}`, { ...f, url: new URL(f.url, location.href).href });
  }
  return [...out.values()];
}

const read = async (path: string): Promise<Blob> => {
  const file = await (await (await navigator.storage.getDirectory()).getFileHandle(path)).getFile();
  return file.slice(0, file.size, "video/mp4");
};

// the last export is kept until the next one, since the browser may still be copying it out
async function clearOld() {
  const root = await navigator.storage?.getDirectory?.().catch(() => null);
  if (!root) return;
  for await (const name of root.keys())
    if (name.startsWith(PREFIX)) await root.removeEntry(name).catch(() => {});
}
