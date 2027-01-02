// cuts of the scripts with thousands of letters, copied from their fontsource packages into
// public/fonts/world (gitignored) with a list of which letters each cut holds. a page fetches
// only the cuts its words need. usage: node scripts/world-fonts.mjs
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const PACKAGES = [
  "@fontsource-variable/noto-sans-sc",
  "@fontsource/ma-shan-zheng",
  "@fontsource/zcool-kuaile",
  "@fontsource-variable/noto-sans-jp",
  "@fontsource/kaisei-tokumin",
  "@fontsource-variable/noto-sans-kr",
  "@fontsource/black-han-sans",
];
const out = join(import.meta.dirname, "../public/fonts/world");
const { resolve } = createRequire(import.meta.url);
rmSync(out, { recursive: true, force: true });

for (const name of PACKAGES) {
  const from = dirname(resolve(`${name}/index.css`));
  const slug = name.split("/")[1];
  mkdirSync(join(out, slug), { recursive: true });
  const css = readFileSync(join(from, "index.css"), "utf8");
  const cuts = [
    ...css.matchAll(/url\(\.\/files\/([^)]+\.woff2)\)[^}]*?unicode-range:\s*([^;]+);/g),
  ];
  if (!cuts.length) throw new Error(`${name} has no cuts to read`);
  for (const [i, [, file]] of cuts.entries())
    copyFileSync(join(from, "files", file), join(out, slug, `${i}.woff2`));
  const ranges = cuts.map(([, , range]) => range.replaceAll(/\s/g, ""));
  writeFileSync(join(out, slug, "ranges.json"), JSON.stringify(ranges));
}
console.log(`world fonts: ${PACKAGES.length} families`);
