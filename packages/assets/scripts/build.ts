// builds the static asset library into apps/web/public/assets/library (gitignored).
// usage: node --experimental-strip-types scripts/build.ts <outDir>
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { toMono } from "../src/svg-path.ts";

const require = createRequire(import.meta.url);
const out = process.argv[2];
if (!out) throw new Error("pass the output directory");

type Icon = { body: string; width?: number; height?: number };
type Pick = (name: string) => "line" | "fill" | "color" | null;
const CHUNK = 300;
const STYLE = { line: 0, fill: 1, color: 2 } as const;

const SETS: { id: string; name: string; licence: string; kind: string; pick: Pick }[] = [
  { id: "lucide", name: "Lucide", licence: "ISC", kind: "icon", pick: () => "line" },
  {
    id: "tabler",
    name: "Tabler",
    licence: "MIT",
    kind: "icon",
    pick: (n) => (n.endsWith("-filled") ? "fill" : "line"),
  },
  {
    id: "ph",
    name: "Phosphor",
    licence: "MIT",
    kind: "icon",
    pick: (n) =>
      n.endsWith("-fill") ? "fill" : /-(bold|light|thin|duotone)$/.test(n) ? null : "line",
  },
  {
    id: "mingcute",
    name: "MingCute",
    licence: "Apache-2.0",
    kind: "icon",
    pick: (n) => (n.endsWith("-fill") ? "fill" : n.endsWith("-line") ? "line" : null),
  },
  {
    id: "fluent-emoji-flat",
    name: "Fluent stickers",
    licence: "MIT",
    kind: "sticker",
    pick: () => "color",
  },
  {
    id: "flat-color-icons",
    name: "Flat colour",
    licence: "MIT",
    kind: "illustration",
    pick: () => "color",
  },
];

rmSync(out, { recursive: true, force: true });
const sets: unknown[] = [];
const items: [string, number, number, number, ...number[]][] = [];
let skipped = 0;

SETS.forEach((set, si) => {
  const json = JSON.parse(
    readFileSync(require.resolve(`@iconify-json/${set.id}/icons.json`), "utf8"),
  ) as { icons: Record<string, Icon>; width?: number; height?: number };
  const vb = json.width ?? 16;
  // only some sets ship categories (fluent emoji: food and drink, animals and nature, ...)
  const meta = JSON.parse(
    readFileSync(require.resolve(`@iconify-json/${set.id}/metadata.json`), "utf8"),
  ) as { categories?: Record<string, string[]> };
  const cats = Object.keys(meta.categories ?? {});
  const catOf = new Map<string, number>();
  cats.forEach((c, i) => {
    for (const n of meta.categories![c]!) catOf.set(n, i);
  });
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
          .replace(/[^a-z]+/g, " ")
          .trim(),
      ),
    }),
  });
  const cat = (name: string) => (catOf.has(name) ? [catOf.get(name)!] : []);
  const chunks: Record<string, [string, string, number, number]>[] = [];
  for (const [name, icon] of Object.entries(json.icons).sort(([a], [b]) => a.localeCompare(b))) {
    const style = set.pick(name);
    if (!style) continue;
    if (style === "color") {
      const w = icon.width ?? vb;
      const h = icon.height ?? json.height ?? vb;
      const dir = join(out, "svg", set.id);
      mkdirSync(dir, { recursive: true });
      writeFileSync(
        join(dir, `${name}.svg`),
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 16}" height="${h * 16}">${icon.body}</svg>`,
      );
      items.push([name, si, STYLE.color, -1, ...cat(name)]);
      continue;
    }
    const mono = toMono(icon.body);
    if (!mono) {
      skipped++;
      continue;
    }
    if (!chunks.length || Object.keys(chunks.at(-1)!).length >= CHUNK) chunks.push({});
    const chunk = chunks.at(-1)!;
    chunk[name] = [mono.mode === "fill" ? "f" : "s", mono.d, mono.width ?? 0, mono.evenodd ? 1 : 0];
    items.push([name, si, STYLE[style], chunks.length - 1, ...cat(name)]);
  }
  const dir = join(out, "icons", set.id);
  mkdirSync(dir, { recursive: true });
  for (const [i, c] of chunks.entries()) writeFileSync(join(dir, `${i}.json`), JSON.stringify(c));
});

writeFileSync(join(out, "index.json"), JSON.stringify({ v: 1, sets, items }));
console.log(`asset library: ${items.length} items, ${skipped} skipped, in ${out}`);
