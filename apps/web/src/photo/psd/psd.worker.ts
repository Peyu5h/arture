import { openPsd, type ReadLayer, savePsd } from "@arture/photo/psd";
import type { FromWorker, ToWorker } from "./protocol";

const send = (m: FromWorker, own: Transferable[] = []) => postMessage(m, { transfer: own });
const buffers = ({ pixels, mask }: ReadLayer) =>
  [...pixels, ...(mask?.pieces ?? [])].map(([, bytes]) => bytes.buffer);

function work(m: ToWorker) {
  if (m.kind === "save") {
    const bytes = savePsd(m.w, m.h, m.layers, m.whole);
    return send({ kind: "saved", bytes }, [bytes]);
  }
  const { layers, ...rest } = openPsd(m.bytes);
  for (const read of layers) send({ kind: "layer", read }, buffers(read));
  send({ kind: "opened", ...rest });
}

self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  try {
    work(data);
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    // what the reader says about memory means nothing to a person
    send({
      kind: "failed",
      error: /memory|allocation/i.test(error) ? "It is too large for this browser." : error,
    });
  }
};
