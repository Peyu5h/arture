import { Cutter, Locked, made, unlock, write } from "@arture/pdf/write";
import type { FromWorker, Tasks, ToWorker } from "./protocol";
import { repack } from "./repack";

const cutters = new Map<string, Cutter>();

async function free({ bytes, password }: Tasks["unlock"]["give"]) {
  try {
    return await unlock(bytes, password);
  } catch (e) {
    if (e instanceof Locked) return null;
    throw e;
  }
}

// a file is handed over once, when its first page is cut
async function cut({ file, bytes, ...page }: Tasks["cut"]["give"]) {
  const cutter = cutters.get(file) ?? (bytes && (await Cutter.open(bytes)));
  if (!cutter) return "bytes";
  cutters.set(file, cutter);
  return cutter.cut(page.page, page.gone, page.strings);
}

function run(m: ToWorker) {
  if (m.name === "unlock") return free(m.give);
  if (m.name === "cut") return cut(m.give);
  if (m.name === "make") return made(m.give);
  const { light, ...job } = m.give;
  return write(job, light ? repack : undefined);
}

self.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
  const { id } = data;
  try {
    const value = await run(data);
    const own = value instanceof Uint8Array ? [value.buffer as ArrayBuffer] : [];
    postMessage({ id, value } satisfies FromWorker, { transfer: own });
  } catch (e) {
    postMessage({ id, error: e instanceof Error ? e.message : String(e) } satisfies FromWorker);
  }
};
