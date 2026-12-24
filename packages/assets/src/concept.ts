// the plain idea behind an icon name: "calendar-check-2" and "circle-user-filled" are drawings of
// a calendar and a user. every set shares these ideas, so tags and vectors are kept per idea
const NOISE = new Set(["fill", "filled", "line", "outline", "regular", "alt"]);
const FRAMES = new Set(["circle", "square", "octagon", "diamond", "hexagon", "round", "rounded"]);
const STATES = new Set(
  "off plus minus x check add remove cancel up down left right top bottom small bold simple duotone dot dots slash search settings cog pause play exclamation question bolt code dollar star pin share heart bar vertical horizontal in out on 1 2 3 stroke".split(
    " ",
  ),
);
export const TONE = /-(light|medium-light|medium|medium-dark|dark)$/;

export const nameWords = (name: string) =>
  name
    .replace(TONE, "")
    .split(/[-\s]+/)
    .filter((w) => w && !NOISE.has(w) && !/^\d+$/.test(w));

export function concept(name: string) {
  const w = nameWords(name);
  while (w.length > 1 && FRAMES.has(w[0]!)) w.shift();
  while (w.length > 1 && (STATES.has(w.at(-1)!) || FRAMES.has(w.at(-1)!))) w.pop();
  return w.join(" ") || name;
}

// drawn as the bare idea: no badge, no state, no skin tone variant
export const isPlain = (name: string) =>
  !TONE.test(name) && concept(name) === nameWords(name).join(" ");
