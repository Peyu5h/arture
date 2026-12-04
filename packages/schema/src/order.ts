import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";

export function indexBetween(before: string | null, after: string | null) {
  return generateKeyBetween(before, after);
}

export function indicesBetween(before: string | null, after: string | null, count: number) {
  return generateNKeysBetween(before, after, count);
}

export function compareOrder(a: { index: string; id: string }, b: { index: string; id: string }) {
  if (a.index === b.index) return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  return a.index < b.index ? -1 : 1;
}
