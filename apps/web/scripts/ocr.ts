import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const find = createRequire(import.meta.url).resolve;
const home = (name: string) => dirname(find(`${name}/package.json`));
export const OCR_VERSION: string = JSON.parse(
  readFileSync(join(home("tesseract.js"), "package.json"), "utf8"),
).version;

// what reads the words of a scan: the reader and its english letters. they come from here and not
// from elsewhere, so a page stays on the device and needs nobody else
export function serveOcr(at: string) {
  const to = join(at, "public/ocr", OCR_VERSION);
  if (existsSync(to)) return;
  mkdirSync(to, { recursive: true });
  for (const from of [
    join(home("tesseract.js"), "dist/worker.min.js"),
    join(home("tesseract.js-core"), "tesseract-core-simd-lstm.wasm.js"),
    join(home("@tesseract.js-data/eng"), "4.0.0_best_int/eng.traineddata.gz"),
  ])
    copyFileSync(from, join(to, from.split("/").at(-1)!));
}
