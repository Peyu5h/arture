import type { LayerOf } from "@arture/photo";

export function cssOf(fill: LayerOf<"fill">["fill"]): string {
  if (typeof fill === "string") return fill;
  const stops = fill.stops.map((s) => `${s.c} ${s.o * 100}%`).join();
  return fill.t === "radial"
    ? `radial-gradient(${stops})`
    : `linear-gradient(${fill.angle ?? 90}deg, ${stops})`;
}
