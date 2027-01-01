// writes every sample as a pdf into a folder, to look at: tsx scripts/look.ts <folder> [slug...]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DESIGN, type FontId, layOut } from "../src";
import { SAMPLES } from "../src/samples";
import { Faces } from "../src/write/faces";
import { writePdf } from "../src/write/pdf";

const [out = "out", ...only] = process.argv.slice(2);
const load = async (id: FontId) =>
  new Uint8Array(
    readFileSync(join(import.meta.dirname, `../../../apps/web/public/fonts/resume/${id}.ttf`)),
  );
mkdirSync(out, { recursive: true });
for (const { slug, resume } of SAMPLES) {
  if (only.length && !only.includes(slug)) continue;
  const d = DESIGN[resume.look.design];
  const faces = await Faces.load([d.top, d.head, d.strong, d.body, d.quiet], load);
  const laid = layOut(resume, faces.measure);
  writeFileSync(join(out, `${slug}.pdf`), await writePdf(laid, resume, load));
  console.log(slug, resume.look.design, laid.pages.length, laid.full.toFixed(2));
}
