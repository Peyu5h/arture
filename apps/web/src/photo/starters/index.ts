import type { Made } from "./parts";
import * as print from "./print";
import * as shop from "./shop";
import * as social from "./social";

// by the ids of the library
export const FILES: Record<string, Made> = { ...social, ...shop, ...print };
