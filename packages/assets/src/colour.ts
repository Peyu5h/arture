// the names people search by
export const COLOURS = [
  "red",
  "orange",
  "yellow",
  "gold",
  "green",
  "teal",
  "blue",
  "navy",
  "purple",
  "pink",
  "brown",
  "cream",
  "white",
  "grey",
  "black",
] as const;
export type Colour = (typeof COLOURS)[number];
const PLAIN = new Set<Colour>(["cream", "white", "grey", "black"]);
const HUES: [upTo: number, name: Colour][] = [
  [12, "pink"],
  [36, "red"],
  [73, "orange"],
  [112, "yellow"],
  [168, "green"],
  [218, "teal"],
  [285, "blue"],
  [328, "purple"],
  [360, "pink"],
];

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

// red, green and blue from 0 to 255, named by lightness, strength and hue in oklch
export function colourName(red: number, green: number, blue: number): Colour {
  const [r, g, b] = [linear(red / 255), linear(green / 255), linear(blue / 255)];
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b);
  const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
  const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  const light = 0.2105 * l + 0.7936 * m - 0.0041 * s;
  const x = 1.978 * l - 2.4286 * m + 0.4506 * s;
  const y = 0.026 * l + 0.7828 * m - 0.8087 * s;
  const strong = Math.hypot(x, y);
  const hue = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  if (light < 0.24 && strong < 0.045) return "black";
  const warm = hue > 35 && hue < 115;
  if (warm && light > 0.84 && strong > 0.008 && strong < 0.07) return "cream";
  if (strong < 0.028) return light > 0.93 ? "white" : light < 0.27 ? "black" : "grey";
  if (warm && light > 0.7 && strong < 0.07) return "cream";
  if (hue > 25 && hue < 100 && light < 0.6 && strong < 0.135) return "brown";
  if (hue > 225 && hue < 290 && light < 0.4) return "navy";
  if (hue > 70 && hue < 96 && light < 0.82 && strong < 0.16) return "gold";
  if (hue < 40 || hue > 350)
    return light > 0.7 ? "pink" : light < 0.45 || hue > 12 ? "red" : "pink";
  return HUES.find(([to]) => hue <= to)![1];
}

// what the eye would call a picture: names by share, a bright accent counting well above its size
export function mainColours(pixels: ArrayLike<number>, channels = 3, most = 4): Colour[] {
  const share = new Map<Colour, number>();
  let total = 0;
  for (let i = 0; i < pixels.length; i += channels) {
    if (channels === 4 && pixels[i + 3]! < 128) continue;
    const name = colourName(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!);
    share.set(name, (share.get(name) ?? 0) + 1);
    total++;
  }
  return [...share]
    .map(([name, n]) => ({ name, n: n / total, weight: (n / total) * (PLAIN.has(name) ? 1 : 2) }))
    .filter(({ name, n }) => n > (PLAIN.has(name) ? 0.2 : 0.035))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, most)
    .map(({ name }) => name);
}
