import { createWorker, OEM, type Page } from "tesseract.js";
import type { PdfSession } from "../session";
import type { Language } from "./languages";
import { type Found, type Scans, scanName } from "./placed";

const HOME = process.env.OCR!;
const MORE = "https://cdn.jsdelivr.net/npm/@tesseract.js-data";
// dots an inch a page is read at, and how sure a word has to be to be kept
const DPI = 300;
const SURE = 30;
// of the height of a line, what its letters are large
const LETTER = 0.8;

// pages whose file holds no words: a scan, or a photo of a page
export async function scansIn(s: PdfSession) {
  const out: string[] = [];
  for (const { id, source } of s.pages) {
    const read = source && (await s.words.page(source).catch(() => null));
    if (read?.scan) out.push(id);
  }
  return out;
}

const round = (v: number) => Math.round(v * 100) / 100;
function wordsOf({ blocks }: Page, k: number): Found[] {
  const lines = (blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
  return lines.flatMap(({ baseline: b, bbox, words }) => {
    const lean = (b.y1 - b.y0) / (b.x1 - b.x0 || 1);
    const size = round((bbox.y1 - bbox.y0) * LETTER * k);
    const angle = round((Math.atan(lean) * 180) / Math.PI);
    return words
      .filter((w) => w.confidence >= SURE && w.text.trim())
      .map(({ text, bbox: { x0, x1 } }): Found => {
        const y = b.y0 + (x0 - b.x0) * lean;
        return [text, round(x0 * k), round(y * k), round((x1 - x0) * k), size, angle];
      });
  });
}

type Watch = { signal: AbortSignal; onPage: (done: number) => void };
// reads the words of these pages and keeps them with the file, to be found, copied and saved.
// answers how many words there were. it all happens on this device
export async function readScans(
  s: PdfSession,
  ids: readonly string[],
  language: Language,
  { signal, onPage }: Watch,
) {
  const scans: Scans = s.engine.ydoc.getMap("scans");
  const worker = await createWorker(language, OEM.LSTM_ONLY, {
    workerPath: `${HOME}worker.min.js`,
    corePath: `${HOME}tesseract-core-simd-lstm.wasm.js`,
    langPath: language === "eng" ? HOME.slice(0, -1) : `${MORE}/${language}/4.0.0_best_int`,
    workerBlobURL: false,
    // it says the same once more as an error
    errorHandler: () => {},
  });
  const stop = () => void worker.terminate();
  signal.addEventListener("abort", stop, { once: true });
  let count = 0;
  try {
    for (const [i, id] of ids.entries()) {
      onPage(i);
      const source = s.pages.find((p) => p.id === id)?.source;
      if (!source || signal.aborted) continue;
      const page = await s.reader.page(source.file, source.page);
      const { canvas, scale } = await s.sheets.paint(page, { turn: 0 }, DPI / 72);
      const { data } = await worker.recognize(canvas, {}, { blocks: true, text: false });
      if (signal.aborted) break;
      const found = wordsOf(data, 1 / scale);
      count += found.length;
      scans.set(scanName(source), found);
    }
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
  return count;
}
