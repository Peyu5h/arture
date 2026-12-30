import type { Color as ColorShape, Gradient } from "@arture/schema";
import type { z } from "zod";
import { lookup } from "../model/curve";
import { BANDS } from "../model/develop";
import type { Settled } from "../model/looks";

type Color = z.infer<typeof ColorShape>;
export function rgba(c: Color): [number, number, number, number] {
  const n = Number.parseInt(c.slice(1).padEnd(8, "f"), 16);
  return [(n >>> 24) / 255, ((n >>> 16) & 255) / 255, ((n >>> 8) & 255) / 255, (n & 255) / 255];
}
const rgb = (c: Color) => rgba(c).slice(0, 3);
const part = (v: number | undefined) => (v ?? 0) / 100;

// warmer light has more red and less blue, kept as bright as it was
function gainOf(d: Settled): number[] {
  const [t, m] = [part(d.temperature), part(d.tint)];
  const g = [1 + t * 0.32 + m * 0.1, 1 - m * 0.22 + Math.abs(t) * 0.02, 1 - t * 0.4 + m * 0.12];
  const bright = 0.2126 * g[0]! + 0.7152 * g[1]! + 0.0722 * g[2]!;
  const light = 2 ** (part(d.exposure) * 2.5);
  return g.map((v) => (v / bright) * light);
}

// what each hue is moved by, as a row of 256: hue, saturation, lightness
export function bandsOf(mix: Settled["mix"]): Float32Array {
  const at = [0, 30, 60, 120, 180, 225, 270, 315, 360];
  const of = (i: number) => mix?.[BANDS[i % BANDS.length]!];
  const out = new Float32Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    const hue = (i / 255) * 360;
    const k = Math.min(
      BANDS.length - 1,
      at.findLastIndex((a) => a <= hue),
    );
    const t = (hue - at[k]!) / (at[k + 1]! - at[k]!);
    const ease = t * t * (3 - 2 * t);
    const [a, b] = [of(k), of(k + 1)];
    const mid = (key: "h" | "s" | "l") => part(a?.[key]) * (1 - ease) + part(b?.[key]) * ease;
    out.set([mid("h") / 8, mid("s"), mid("l") * 0.6, 1], i * 4);
  }
  return out;
}
export const tableOf = (d: Settled) => lookup(d);

export function runOf(fill: Color | Gradient): Float32Array {
  const out = new Float32Array(256 * 4);
  const stops =
    typeof fill === "string"
      ? [{ o: 0, c: rgba(fill) }]
      : fill.stops.map((s) => ({ o: s.o, c: rgba(s.c) })).sort((a, b) => a.o - b.o);
  for (let i = 0; i < 256; i++) {
    const o = i / 255;
    const k = stops.findIndex((s) => s.o >= o);
    const [a, b] = [stops[k < 0 ? stops.length - 1 : Math.max(0, k - 1)]!, stops.at(k)!];
    const t = b.o > a.o ? Math.min(1, Math.max(0, (o - a.o) / (b.o - a.o))) : 0;
    out.set(
      a.c.map((v, c) => v + (b.c[c]! - v) * t),
      i * 4,
    );
  }
  return out;
}

// the settings of the step that works out light and colour
export function developValues(d: Settled) {
  const [low, high] = d.split
    ? [rgb(d.split.shadows), rgb(d.split.lights)]
    : [
        [0, 0, 0],
        [0, 0, 0],
      ];
  const [dark, light] = d.duotone
    ? d.duotone.map(rgb)
    : [
        [0, 0, 0],
        [0, 0, 0],
      ];
  return {
    gain: gainOf(d),
    tintLow: low!,
    tintHigh: high!,
    toneLow: dark!,
    toneHigh: light!,
    contrast: part(d.contrast),
    highlights: part(d.highlights),
    shadows: part(d.shadows),
    whites: part(d.whites),
    blacks: part(d.blacks),
    vibrance: part(d.vibrance),
    saturation: part(d.saturation),
    hue: (d.hue ?? 0) / 360,
    split: part(d.split?.amount),
    grey: d.grey,
    tones: d.tones,
    posterize: d.posterize ?? 0,
    invert: !!d.invert,
    cut: d.threshold !== undefined,
    threshold: d.threshold ?? 0,
    fade: part(d.fade),
    vignette: part(d.vignette),
  };
}

const HERE = ["clarity", "sharpen", "smooth", "blur", "pixelate"] as const;
// whether the step for light and colour has anything to do
export const isColoured = (d: Settled) =>
  Object.entries(d).some(
    ([k, v]) => !HERE.includes(k as never) && v !== undefined && v !== 0 && v !== false,
  );
