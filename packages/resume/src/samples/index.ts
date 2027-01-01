import type { Sample } from "./make";
import { MAKERS } from "./makers";
import { OFFICE } from "./office";
import { CARE } from "./people";

export type { Sample } from "./make";
export const SAMPLES: Sample[] = [...OFFICE, ...MAKERS, ...CARE];
export const sampleOf = (slug: string) => SAMPLES.find((s) => s.slug === slug);
