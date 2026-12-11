import { contrast, type DocStore } from "@arture/engine";
import type { Op } from "@arture/schema";
import type { Palette } from "./palettes";
import { type Measure, refont } from "./refont";
import { chroma, hex, mix, restyle } from "./restyle";
import type { Face } from "./type";

const light = (c: string) => contrast(c, "#000000");
// moves c toward `to` until it reads at min against every backdrop
function readable(c: string, on: string[], min: number, to: string) {
  for (let t = 0; t <= 1; t += 0.05) {
    const m = mix(c, to, t);
    if (on.every((b) => contrast(m, b) >= min)) return m;
  }
  return to;
}

// a full role palette from one to five brand colours. a dark neutral first means a dark
// brand; otherwise the lightest neutral (or off white) is the page. the most saturated
// colour is the accent, the next the pop; ink, muted and surface are derived to stay readable
export function brandPalette(colors: readonly string[], name = "Brand"): Palette {
  const cs = [...new Set(colors.map(hex))];
  const neutrals = cs.filter((c) => chroma(c) < 0.2);
  const dark = neutrals[0] === cs[0] && light(cs[0]!) < 3;
  const pick = (xs: string[], by: (c: string) => number) =>
    xs.reduce<string | undefined>((a, b) => (a === undefined || by(b) > by(a) ? b : a), undefined);
  const bg = dark
    ? cs[0]!
    : (pick(
        neutrals.filter((c) => light(c) > 14),
        light,
      ) ?? "#faf9f7");
  const far = dark ? "#ffffff" : "#000000";
  const loud = cs.filter((c) => c !== bg).sort((a, b) => chroma(b) - chroma(a));
  const inkPick = pick(
    cs.filter((c) => c !== bg && chroma(c) < 0.35),
    (c) => contrast(c, bg),
  );
  const ink = readable(inkPick ?? (dark ? "#f5f5f2" : "#18181b"), [bg], 7, far);
  const surface = readable(mix(bg, loud[0] ?? ink, 0.08), [ink], 4.5, bg);
  const muted = readable(mix(ink, bg, 0.4), [bg, surface], 4.5, ink);
  // loud colours carry labels too, so white or near black must read on them
  const solid = (c: string) =>
    readable(readable(c, [bg], 3, far), [dark ? "#111111" : "#ffffff"], 4.6, far);
  const accent = solid(loud[0] ?? ink);
  const pop = solid(loud[1] ?? mix(accent, ink, 0.5));
  return { id: "brand", name, tags: ["brand"], bg, surface, ink, muted, accent, pop };
}

// brand colours and faces together, as one batch; ctx shrinks text that no longer fits
export function applyBrand(
  store: DocStore,
  pageId: string,
  colors: readonly string[],
  heading: Face,
  body: Face,
  ctx?: Measure,
): Op[] {
  const base = restyle(store, pageId, brandPalette(colors));
  return refont(store, pageId, { heading, body }, base, ctx);
}
