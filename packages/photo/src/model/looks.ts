import type { Develop } from "./develop";
import { SLIDERS } from "./develop";

// ready looks, each a set of the same settings anybody could make
export const LOOKS: { id: string; name: string; of: Develop }[] = [
  { id: "crisp", name: "Crisp", of: { contrast: 18, clarity: 28, vibrance: 18, sharpen: 25 } },
  {
    id: "bright",
    name: "Bright",
    of: { exposure: 14, shadows: 30, highlights: -15, vibrance: 14 },
  },
  {
    id: "warm",
    name: "Warm",
    of: { temperature: 26, vibrance: 12, shadows: 10, highlights: -12, contrast: 6 },
  },
  { id: "cool", name: "Cool", of: { temperature: -24, contrast: 10, vibrance: 8, highlights: 6 } },
  {
    id: "film",
    name: "Film",
    of: {
      fade: 26,
      contrast: -6,
      saturation: -12,
      grain: 22,
      split: { shadows: "#1f4a5c", lights: "#e8c07a", amount: 22 },
    },
  },
  {
    id: "teal",
    name: "Teal and amber",
    of: {
      contrast: 14,
      vibrance: 14,
      split: { shadows: "#0f5a63", lights: "#e59a4f", amount: 36 },
    },
  },
  {
    id: "faded",
    name: "Faded",
    of: { fade: 40, saturation: -26, contrast: -10, highlights: -10 },
  },
  { id: "rich", name: "Rich", of: { saturation: 16, vibrance: 24, contrast: 16, blacks: -14 } },
  {
    id: "dusk",
    name: "Dusk",
    of: {
      exposure: -10,
      temperature: 12,
      tint: 14,
      split: { shadows: "#3b2a63", lights: "#e58f6b", amount: 32 },
    },
  },
  {
    id: "forest",
    name: "Forest",
    of: {
      temperature: -6,
      mix: { green: { h: 14, s: -18, l: -12 }, yellow: { h: 20, s: -20 } },
      contrast: 10,
    },
  },
  { id: "mono", name: "Black and white", of: { mono: true, contrast: 14, clarity: 14 } },
  {
    id: "noir",
    name: "Noir",
    of: { mono: true, contrast: 42, blacks: -26, grain: 24, vignette: -36 },
  },
  { id: "silver", name: "Silver", of: { mono: true, fade: 18, highlights: 14, clarity: 22 } },
  {
    id: "sepia",
    name: "Sepia",
    of: { duotone: ["#2a1c12", "#f4e6cf"], fade: 8, grain: 12 },
  },
  { id: "soft", name: "Soft", of: { clarity: -34, highlights: -16, shadows: 20, contrast: -8 } },
];

// how much of black and white, and of two tones, is mixed in: a look may bring half of them
export type Settled = Omit<Develop, "look"> & { grey: number; tones: number };

// a look at its strength with the settings of the layer added on top
export function settled(d: Develop | undefined): Settled {
  const { look, ...own } = d ?? {};
  const base = look && LOOKS.find((l) => l.id === look.id)?.of;
  const out: Settled = { ...own, grey: own.mono ? 1 : 0, tones: own.duotone ? 1 : 0 };
  if (!base) return out;
  const k = look.amount / 100;
  for (const s of SLIDERS) {
    const v = (base[s] ?? 0) * k + (own[s] ?? 0);
    if (v) out[s] = v;
  }
  if (base.split && !own.split) out.split = { ...base.split, amount: (base.split.amount ?? 0) * k };
  if (base.mix) {
    const mix = { ...own.mix };
    for (const [band, m] of Object.entries(base.mix)) {
      const b = band as keyof typeof mix;
      const mine = mix[b];
      mix[b] = {
        h: (m?.h ?? 0) * k + (mine?.h ?? 0),
        s: (m?.s ?? 0) * k + (mine?.s ?? 0),
        l: (m?.l ?? 0) * k + (mine?.l ?? 0),
      };
    }
    out.mix = mix;
  }
  if (base.mono) out.grey = Math.max(out.grey, k);
  if (base.duotone && !own.duotone) [out.duotone, out.tones] = [base.duotone, k];
  return out;
}
