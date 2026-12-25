import { factsPrompt, type PieceBrief } from "./brief";
import { guide } from "./guides";
import { LOOKS, lookFor } from "./looks";

// goes after the fixed prompt, so the cached part stays the same
export function piecePrompt(p: PieceBrief, request: string, page: { w: number; h: number }) {
  const picked = LOOKS[p.kind].find((l) => l.id === p.look);
  const look = picked ?? lookFor(p.kind, request);
  const photo =
    p.photo &&
    `Their photo is asset "photo:${p.photo.id}", ${p.photo.w} by ${p.photo.h}. It is the hero, or the logo if it is one: then keep it whole, small and once.`;
  return [guide(p.kind, look, !!picked, page, !!p.photo), photo, factsPrompt(p)]
    .filter(Boolean)
    .join("\n\n");
}

// whether the work starts by looking for a photo
export const startsWithPhoto = (p: PieceBrief, request: string) =>
  !p.photo && !!(LOOKS[p.kind].find((l) => l.id === p.look) ?? lookFor(p.kind, request)).photo;
