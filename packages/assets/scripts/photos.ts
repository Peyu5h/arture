// the rendered sets of the library: each file as it is, and a small one for the panel
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { PICTURE_USES, pictures } from "../rendered/index.ts";
import { COLOURS, mainColours } from "../src/colour.ts";
import type { Library, SetInfo } from "../src/types.ts";

const ART = join(import.meta.dirname, "../art/rendered");
// two pixels for every one of the largest tile
const SMALL = 224;
const SETS = [
  { id: "solid", name: "Arture 3D", kind: "object" },
  { id: "backdrops", name: "Arture gradients", kind: "illustration" },
] as const;

export async function photos(out: string, sets: SetInfo[], items: Library["items"]) {
  for (const { id, name, kind } of SETS) {
    const list = pictures(id);
    const from = [...new Set(list.flatMap((p) => p.from ?? []))];
    const at = sets.push({
      id,
      name,
      licence: "MIT",
      kind,
      vb: 1000,
      cats: [...PICTURE_USES],
      photo: true,
      from,
    });
    for (const dir of ["pictures", "small"]) mkdirSync(join(out, dir, id), { recursive: true });
    const rows = await Promise.all(
      list.map(async (p): Promise<Library["items"][number]> => {
        const file = join(ART, id, `${p.name}.webp`);
        copyFileSync(file, join(out, "pictures", id, `${p.name}.webp`));
        const small = sharp(file).resize(SMALL, SMALL, { fit: "inside" });
        await small
          .clone()
          .webp({ quality: 78 })
          .toFile(join(out, "small", id, `${p.name}.webp`));
        const { data, info } = await small
          .resize(48, 48, { fit: "inside" })
          .raw()
          .toBuffer({ resolveWithObject: true });
        const mask = mainColours(data, info.channels).reduce(
          (sum, c) => sum | (1 << COLOURS.indexOf(c)),
          0,
        );
        return [
          p.name,
          at - 1,
          2,
          -1,
          PICTURE_USES.indexOf(p.use),
          Math.round((p.w / p.h) * 100),
          mask,
          p.from ? from.indexOf(p.from) : -1,
        ];
      }),
    );
    items.push(...rows);
  }
}
