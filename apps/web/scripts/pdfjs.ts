import { cpSync, existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const home = dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json"));
export const PDFJS_VERSION: string = JSON.parse(
  readFileSync(join(home, "package.json"), "utf8"),
).version;

// what pdf.js fetches while it reads a file: letter maps, fonts that a file may leave out, and
// decoders. they are served from here, by version, and are not kept in the repository
export function servePdfjs(at: string) {
  const to = join(at, "public/pdfjs", PDFJS_VERSION);
  if (existsSync(to)) return;
  for (const part of ["cmaps", "standard_fonts", "iccs", "wasm"])
    cpSync(join(home, part), join(to, part), { recursive: true });
}
