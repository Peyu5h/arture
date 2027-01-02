// builds the static asset library into apps/web/public/assets/library (gitignored).
// usage: node --experimental-strip-types scripts/build.ts <outDir>
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { CONCEPTS } from "../data/concepts.gen.ts";
import { MORE } from "../data/more.gen.ts";
import { COLOURS, mainColours } from "../src/colour.ts";
import { toMono } from "../src/svg-path.ts";
import type { Chunk, Library, SetInfo } from "../src/types.ts";
import { photos } from "./photos.ts";
import { icons, SETS } from "./sets.ts";

const out = process.argv[2];
if (!out) throw new Error("pass the output directory");
// a chunk is what one tile makes the browser fetch
const CHUNK = { items: 300, bytes: 200_000 };
const STYLE = { line: 0, fill: 1, color: 2 } as const;

rmSync(out, { recursive: true, force: true });
const sets: SetInfo[] = [];
const items: Library["items"] = [];
const tinted: Promise<void>[] = [];
let skipped = 0;

async function colours(svg: string, size = 24): Promise<number> {
  const small = sharp(Buffer.from(svg)).resize(size, size, { fit: "fill", kernel: "nearest" });
  const { data, info } = await small.raw().toBuffer({ resolveWithObject: true });
  const main = mainColours(data, info.channels);
  // confetti is too fine to show at that size
  if (!main.length && size < 150) return colours(svg, 150);
  return main.reduce((sum, c) => sum | (1 << COLOURS.indexOf(c)), 0);
}

SETS.forEach((set, si) => {
  const { vb, height, cats, list } = icons(set);
  sets.push({
    id: set.id,
    name: set.name,
    licence: set.licence,
    ...(set.credit && { credit: set.credit }),
    kind: set.kind,
    vb,
    ...(cats.length && {
      cats: cats.map((c) =>
        c
          .toLowerCase()
          .match(/[a-z]+/g)!
          .join(" "),
      ),
    }),
  });
  const chunks: Chunk[] = [];
  let bytes = 0;
  mkdirSync(join(out, "svg", set.id), { recursive: true });
  mkdirSync(join(out, "icons", set.id), { recursive: true });
  for (const { name, icon, style, cat } of list) {
    const w = icon.width ?? vb;
    const h = icon.height ?? height;
    const ratio = Math.round((w / h) * 100);
    if (style === "color") {
      const scale = 768 / Math.max(w, h);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${icon.left ?? 0} ${icon.top ?? 0} ${w} ${h}" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}">${icon.body}</svg>`;
      writeFileSync(join(out, "svg", set.id, `${name}.svg`), svg);
      const row: Library["items"][number] = [name, si, STYLE.color, -1, cat ?? -1, ratio];
      items.push(row);
      tinted.push(colours(svg).then((mask) => void row.push(mask)));
      continue;
    }
    const mono = toMono(icon.body);
    if (!mono) {
      skipped++;
      continue;
    }
    bytes += mono.d.length;
    if (!chunks.length || Object.keys(chunks.at(-1)!).length >= CHUNK.items || bytes > CHUNK.bytes)
      bytes = chunks.push({}) && mono.d.length;
    chunks.at(-1)![name] = [
      mono.mode === "fill" ? "f" : "s",
      mono.d,
      mono.width ?? 0,
      mono.evenodd ? 1 : 0,
      ...(w === vb && h === vb ? [] : [w, h]),
    ];
    const known = ratio === 100 ? (cat === undefined ? [] : [cat]) : [cat ?? -1, ratio];
    items.push([name, si, STYLE[style], chunks.length - 1, ...known]);
  }
  for (const [i, c] of chunks.entries())
    writeFileSync(join(out, "icons", set.id, `${i}.json`), JSON.stringify(c));
});
await photos(out, sets, items);
await Promise.all(tinted);

// the first tags are the ones most designers agree on; the rest only help the vectors
const tags = Object.fromEntries(
  [...CONCEPTS, ...MORE].map(([k, t]) => [k, t.split(", ").slice(0, 6).join(" ")]),
);
writeFileSync(join(out, "index.json"), JSON.stringify({ v: 1, sets, items, tags }));
console.log(`asset library: ${items.length} items, ${skipped} skipped, in ${out}`);
