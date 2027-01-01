import * as basics from "./basics";
import * as business from "./business";
import * as life from "./life";
import * as money from "./money";
import type { Made } from "./parts";
import * as team from "./team";

// by the ids of the library
export const FILES: Record<string, Made> = { ...basics, ...money, ...business, ...team, ...life };
