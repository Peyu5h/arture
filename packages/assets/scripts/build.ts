// builds the static asset library into apps/web/public/assets/library (gitignored).
// usage: node --experimental-strip-types scripts/build.ts <outDir>
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CONCEPTS } from "../data/concepts.gen.ts";
import { toMono } from "../src/svg-path.ts";
import type { Chunk, Library, SetInfo } from "../src/types.ts";
import { icons, SETS } from "./sets.ts";

const out = process.argv[2];
if (!out) throw new Error("pass the output directory");
const CHUNK = 300;
const STYLE = { line: 0, fill: 1, color: 2 } as const;

rmSync(out, { recursive: true, force: true });
const sets: SetInfo[] = [];
const items: Library["items"] = [];
let skipped = 0;

SETS.forEach((set, si) => {
  const { vb, height, cats, list } = icons(set);
  sets.push({
    id: set.id,
    name: set.name,
    licence: set.licence,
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
  mkdirSync(join(out, "svg", set.id), { recursive: true });
  mkdirSync(join(out, "icons", set.id), { recursive: true });
  for (const { name, icon, style, cat } of list) {
    const group = cat === undefined ? [] : [cat];
    if (style === "color") {
      const w = icon.width ?? vb;
      const h = icon.height ?? height;
      const scale = 768 / Math.max(w, h);
      writeFileSync(
        join(out, "svg", set.id, `${name}.svg`),
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${icon.left ?? 0} ${icon.top ?? 0} ${w} ${h}" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}">${icon.body}</svg>`,
      );
      items.push([name, si, STYLE.color, -1, ...group]);
      continue;
    }
    const mono = toMono(icon.body);
    if (!mono) {
      skipped++;
      continue;
    }
    if (!chunks.length || Object.keys(chunks.at(-1)!).length >= CHUNK) chunks.push({});
    chunks.at(-1)![name] = [
      mono.mode === "fill" ? "f" : "s",
      mono.d,
      mono.width ?? 0,
      mono.evenodd ? 1 : 0,
    ];
    items.push([name, si, STYLE[style], chunks.length - 1, ...group]);
  }
  for (const [i, c] of chunks.entries())
    writeFileSync(join(out, "icons", set.id, `${i}.json`), JSON.stringify(c));
});

// the first tags are the ones most designers agree on; the rest only help the vectors
const tags = Object.fromEntries(CONCEPTS.map(([k, t]) => [k, t.split(", ").slice(0, 6).join(" ")]));
writeFileSync(join(out, "index.json"), JSON.stringify({ v: 1, sets, items, tags }));
console.log(`asset library: ${items.length} items, ${skipped} skipped, in ${out}`);
