import { ASIA } from "./asia";
import { INDIA } from "./india";
import { CHINA, SOUTH_ASIA, VIETNAM, WORLD } from "./world";

// dealt out one from each part of the world at a time, so no first screen is all one country's
const PARTS = [WORLD, CHINA, ASIA, INDIA, VIETNAM, SOUTH_ASIA];
const longest = Math.max(...PARTS.map((p) => p.length));
export const WISHES = Array.from({ length: longest }, (_, i) =>
  PARTS.flatMap((p) => p.slice(i, i + 1)),
).flat();
