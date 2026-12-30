import type { FromWorker, ToWorker } from "./protocol";

type End = Extract<FromWorker, { kind: "opened" | "saved" }>;
type ReadLayer = Extract<FromWorker, { kind: "layer" }>["read"];

// photoshop files are read and written beside the page, which stays usable meanwhile
export function runPsd(
  m: ToWorker,
  own: Transferable[],
  { onLayer, off }: { onLayer?: (read: ReadLayer) => void; off?: AbortSignal } = {},
): Promise<End> {
  const worker = new Worker(new URL("./psd.worker.ts", import.meta.url), { type: "module" });
  return new Promise<End>((resolve, reject) => {
    off?.addEventListener("abort", () => reject(off.reason));
    worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
      if (data.kind === "layer") onLayer?.(data.read);
      else if (data.kind === "failed") reject(new Error(data.error));
      else resolve(data);
    };
    worker.onerror = () => reject(new Error("It stopped early. The file may be too large."));
    worker.postMessage(m, own);
  }).finally(() => worker.terminate());
}
