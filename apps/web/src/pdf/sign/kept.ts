import { z } from "zod";

const Point = z.object({ x: z.number(), y: z.number() });
const Signature = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("drawn"), strokes: z.array(z.array(Point)), color: z.string() }),
  z.object({ kind: z.literal("typed"), text: z.string(), font: z.string(), color: z.string() }),
]);
export type Signature = z.infer<typeof Signature>;

const KEY = "arture:signatures";
const MOST = 3;

// the last few signatures, for the next file. they never leave this browser
export function keptSignatures(): Signature[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.flatMap((s) => Signature.safeParse(s).data ?? []) : [];
  } catch {
    return [];
  }
}
const write = (list: readonly Signature[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // a full browser only forgets the signature
  }
};
const same = (a: Signature, b: Signature) => JSON.stringify(a) === JSON.stringify(b);

export const keepSignature = (s: Signature) =>
  write([s, ...keptSignatures().filter((x) => !same(x, s))].slice(0, MOST));
export function forgetSignature(s: Signature) {
  write(keptSignatures().filter((x) => !same(x, s)));
}
