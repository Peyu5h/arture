import { BOTANICALS } from "./botanicals.ts";
import { FESTIVE } from "./festive/art.ts";
import { FESTIVE_WORLD } from "./festive/art-world.ts";
import { FLORALS } from "./florals.ts";
import { FRAMES } from "./frames.ts";
import { LABELS } from "./labels.ts";
import { PARTY } from "./party.ts";
import { path, trim } from "./pen.ts";
import { SCENES } from "./scenes.ts";
import { SETTINGS } from "./settings.ts";
import { TEXTURES } from "./textures.ts";
import { THINGS } from "./things.ts";
import type { Art } from "./types.ts";

export { USES } from "./types.ts";
export const ART: Art[] = [
  ...FLORALS,
  ...BOTANICALS,
  ...PARTY,
  ...FESTIVE,
  ...FESTIVE_WORLD,
  ...FRAMES,
  ...THINGS,
  ...LABELS,
  ...SCENES,
  ...SETTINGS,
  ...TEXTURES,
];

// one path to colour on the page, or a picture in its own colours
export function draw(art: Art): { d: string } | { body: string } {
  const flat = (ink: Parameters<typeof trim>[0]) => path(trim(ink, art.w, art.h));
  if ("ink" in art) return { d: flat(art.ink) };
  let defs = "";
  const shapes = art.paint.map(([fill, ink], i) => {
    const [top, foot] = fill.split(">");
    if (foot)
      defs += `<linearGradient id="g${i}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${foot}"/></linearGradient>`;
    return `<path fill="${foot ? `url(#g${i})` : top}" d="${flat(ink)}"/>`;
  });
  return { body: `${defs && `<defs>${defs}</defs>`}${shapes.join("")}` };
}
