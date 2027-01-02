// the plain idea behind an icon name: "calendar-check-2" and "circle-user-filled" are drawings of
// a calendar and a user. every set shares these ideas, so tags and vectors are kept per idea
const NOISE = new Set(["fill", "filled", "line", "outline", "regular", "alt"]);
const FRAMES = new Set(["circle", "square", "octagon", "diamond", "hexagon", "round", "rounded"]);
const STATES = new Set(
  "off plus minus x check add remove cancel up down left right top bottom small bold simple duotone dot dots slash search settings cog pause play exclamation question bolt code dollar star pin share heart bar vertical horizontal in out on 1 2 3 stroke".split(
    " ",
  ),
);
// one drawing of ours comes in several colourings
const LOOKS = ["blush", "terracotta", "cornflower", "bright", "pastel"];
const FINISHES = ["glossy", "chrome", "glassy", "holographic"];
for (const look of [...LOOKS, ...FINISHES]) STATES.add(look);
export const TONE = /-(light|medium-light|medium|medium-dark|dark)$/;

const nameWords = (name: string) =>
  name
    .replace(TONE, "")
    .split(/[-\s]+/)
    .filter((w) => w && !NOISE.has(w) && !/^\d+$/.test(w));

// drawn as the bare idea means no badge, no state and no skin tone variant
export function readName(name: string) {
  const words = nameWords(name);
  let from = 0;
  let to = words.length;
  while (to - from > 1 && FRAMES.has(words[from]!)) from++;
  while (to - from > 1 && (STATES.has(words[to - 1]!) || FRAMES.has(words[to - 1]!))) to--;
  const tone = TONE.test(name);
  return {
    words,
    tone,
    idea: words.slice(from, to).join(" ") || name,
    plain: !tone && to - from === words.length,
  };
}
export const concept = (name: string) => readName(name).idea;
