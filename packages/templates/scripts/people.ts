// the drawn people who hold the place of a photo, as pictures: tsx scripts/people.ts
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { PEOPLE, person } from "@arture/assets/festive";
import { path, trim } from "@arture/assets/pen";
import sharp from "sharp";

const out = join(import.meta.dirname, "../../../apps/web/public/templates/people");
mkdirSync(out, { recursive: true });
for (const [name, look] of Object.entries(PEOPLE)) {
  const shapes = person(look).map(
    ([c, ink]) => `<path fill="${c}" d="${path(trim(ink, 800, 1000))}"/>`,
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="720" height="900">${shapes.join("")}</svg>`;
  await sharp(Buffer.from(svg))
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(join(out, `${name}.webp`));
}
