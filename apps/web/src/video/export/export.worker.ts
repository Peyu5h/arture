import { setFontFallbacks } from "@arture/engine";
import {
  BufferTarget,
  exportCut,
  exportSound,
  StreamTarget,
  writeBackward,
  writeClean,
} from "@arture/video/export";
import { type ExportFont, type FromWorker, ToWorker } from "./protocol";

// the web worker global, without pulling the worker typings into the whole app
const scope = self as unknown as {
  postMessage(m: FromWorker, transfer?: Transferable[]): void;
  fonts?: FontFaceSet;
};
const abort = new AbortController();

self.onmessage = async (e: MessageEvent<unknown>) => {
  const m = ToWorker.parse(e.data);
  if (m.type === "cancel") return abort.abort();
  let told = 0;
  const onProgress = (done: number, total: number) => {
    const now = performance.now();
    if (now - told < 100 && done < total) return;
    told = now;
    scope.postMessage({ type: "progress", done, total });
  };
  try {
    const target = await openTarget(m.path);
    const { signal } = abort;
    const to = { target, signal, onProgress };
    const r =
      m.type === "backward"
        ? await writeBackward({ ...m, ...to })
        : m.type === "clean"
          ? await writeClean({ ...m, ...to })
          : m.type === "sound"
            ? await exportSound({ cut: m.cut, blobOf: async (id) => m.files.get(id), ...to })
            : await exportCut({ ...(await setUp(m)), ...to });
    if (!r.ok) return scope.postMessage({ type: "failed", error: r.error });
    const bytes = target instanceof BufferTarget ? target.buffer : null;
    scope.postMessage({ type: "done", ...(bytes && { bytes }) }, bytes ? [bytes] : []);
  } catch (err) {
    scope.postMessage({ type: "failed", error: err instanceof Error ? err.message : String(err) });
  }
};

async function setUp({ cut, size, files, ...m }: Extract<ToWorker, { type: "start" }>) {
  await loadFonts(m.fonts);
  setFontFallbacks(m.fallbacks);
  return { cut, size, blobOf: async (id: string) => files.get(id) };
}

// straight to disk where the browser allows it, so length is not limited by memory
async function openTarget(path: string) {
  try {
    const root = await navigator.storage.getDirectory();
    const file = await root.getFileHandle(path, { create: true });
    return new StreamTarget(await file.createWritable(), { chunked: true, chunkSize: 1 << 22 });
  } catch {
    return new BufferTarget();
  }
}

async function loadFonts(fonts: ExportFont[]) {
  await Promise.all(
    fonts.map(async (f) => {
      const face = new FontFace(f.family, `url(${f.url})`, {
        weight: f.weight,
        style: f.italic ? "italic" : "normal",
        ...(f.range && { unicodeRange: f.range }),
      });
      scope.fonts?.add(await face.load());
    }),
  );
}
