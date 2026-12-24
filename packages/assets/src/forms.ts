import { around, band, rough, sector, smooth } from "./curve";
import { circle, f, grid, rrect, star } from "./geo";
import type { Shape } from "./shapes";

const TAU = Math.PI * 2;
const rays = (count: number, from = 0, to = 1, inner = 0, cy = 50, r = 50) =>
  Array.from({ length: count }, (_, i) => {
    const w = (to - from) / count;
    return sector(r, inner, from + i * w, from + (i + 0.5) * w, 50, cy);
  }).join("");
// a star with sides that curve in, the soft twinkle of modern posters
const twinkle = (points: number, pinch: number, cx = 50, cy = 50, r = 50) => {
  let d = "";
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * TAU - Math.PI / 2;
    const m = a - Math.PI / points;
    const tip = `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
    const mid = `${f(cx + r * pinch * Math.cos(m))} ${f(cy + r * pinch * Math.sin(m))}`;
    d += i ? `Q${mid} ${tip}` : `M${tip}`;
  }
  return `${d}Z`;
};
const spiral = (turns: number) =>
  smooth(
    Array.from({ length: turns * 12 + 1 }, (_, i) => {
      const r = (i / (turns * 12)) * 48;
      return [50 + r * Math.cos((i / 12) * TAU), 50 + r * Math.sin((i / 12) * TAU)];
    }),
  );
// round petals on a ring, from a daisy to a scalloped plate
export function lobes(count: number, r: number) {
  const p = (i: number) => {
    const a = ((i - 0.5) / count) * TAU - Math.PI / 2;
    return `${f(50 + r * Math.cos(a))} ${f(50 + r * Math.sin(a))}`;
  };
  const bulge = f(r * Math.sin(Math.PI / count) * 1.02);
  const arcs = Array.from({ length: count }, (_, i) => `A${bulge} ${bulge} 0 0 1 ${p(i + 1)}`);
  return `M${p(0)}${arcs.join("")}Z`;
}
// a horizontal slice of the full circle
const slice = (y0: number, y1: number) => {
  const [a, b] = [y0, y1].map((y) => Math.sqrt(2500 - (y - 50) ** 2)) as [number, number];
  return `M${f(50 - a)} ${y0}H${f(50 + a)}A50 50 0 0 1 ${f(50 + b)} ${y1}H${f(50 - b)}A50 50 0 0 1 ${f(50 - a)} ${y0}Z`;
};
// a drop that hit the wall: a soft core, thin necks and round ends
export function splat(seed: number, arms: number, core: number) {
  const r = rough(seed);
  const at = (rad: number, a: number) =>
    `${f(50 + rad * Math.cos(a))} ${f(50 + rad * Math.sin(a))}`;
  // wound the same way as the arms, or the overlaps would cancel out
  const edge = around(Array.from({ length: 9 }, () => core * (0.9 + r() * 0.25)));
  let d = smooth(edge.toReversed(), true);
  for (let i = 0; i < arms; i++) {
    const a = ((i + r() * 0.6) / arms) * TAU;
    const tip = 1.6 + r() * 3.2;
    const far = core + 6 + r() * (41 - core - tip);
    const neck = `${at(core + 2, a)}`;
    d += `M${at(core * 0.85, a + 0.34)}Q${neck} ${at(far, a + (tip * 0.6) / far)}L${at(far, a - (tip * 0.6) / far)}Q${neck} ${at(core * 0.85, a - 0.34)}Z`;
    d += circle(50 + far * Math.cos(a), 50 + far * Math.sin(a), tip);
    if (i % 3 === 0) d += circle(50 + 47 * Math.cos(a + 0.2), 50 + 47 * Math.sin(a + 0.2), tip / 2);
  }
  return d;
}

// abstract geometry and organic shapes for posters
export const FORMS: Shape[] = [
  {
    name: "concentric rings",
    cat: "abstract",
    d: [50, 42, 34, 26, 18, 10].map((r) => circle(50, 50, r)).join(""),
    tags: "circles target ripple radar sound vinyl focus aim signal",
    use: "bold centre piece or a cropped corner on a poster",
    evenodd: true,
  },
  {
    name: "quarter rings",
    cat: "abstract",
    d: [0, 1, 2]
      .map(
        (i) =>
          `M0 ${i * 34}A${100 - i * 34} ${100 - i * 34} 0 0 1 ${100 - i * 34} 100H${83 - i * 34}A${83 - i * 34} ${83 - i * 34} 0 0 0 0 ${17 + i * 34}Z`,
      )
      .join(""),
    tags: "bauhaus arcs corner geometric rainbow modern signal",
    use: "corner block in a bauhaus or modern layout",
  },
  {
    name: "rainbow arch",
    cat: "abstract",
    d: [50, 33, 16].map((r) => sector(r, r - 11, -0.25, 0.25, 50, 75)).join(""),
    tags: "rainbow arcs boho kids pride hope sunrise",
    use: "boho or kids poster, soft header shape",
  },
  {
    name: "sunset stripes",
    cat: "abstract",
    d: `${sector(50, 0, -0.25, 0.25)}${[
      [54, 62],
      [66, 74],
      [78, 85],
      [89, 95],
    ]
      .map(([a, b]) => slice(a!, b!))
      .join("")}`,
    tags: "retro sun horizon summer synthwave beach vacation travel",
    use: "retro travel, summer or music poster",
  },
  {
    name: "rays",
    cat: "abstract",
    d: rays(16),
    tags: "sunburst radial burst light attention retro energy shine",
    use: "energetic backdrop behind a product or headline",
  },
  {
    name: "rays half",
    cat: "abstract",
    d: rays(11, -0.25, 0.25, 0, 75),
    tags: "sunrise sunburst horizon dawn hope morning light energy",
    use: "rising from the bottom edge behind a title",
  },
  {
    name: "pinwheel",
    cat: "abstract",
    d: "M50 0A25 25 0 0 1 50 50ZM100 50A25 25 0 0 1 50 50ZM50 100A25 25 0 0 1 50 50ZM0 50A25 25 0 0 1 50 50Z",
    tags: "bauhaus fan windmill wind geometric motion play",
    use: "modern geometric mark or a repeated tile",
  },
  {
    name: "petal tile",
    cat: "abstract",
    d: "M50 50V0H0A50 50 0 0 0 50 50ZM50 50H100V0A50 50 0 0 0 50 50ZM50 50V100H100A50 50 0 0 0 50 50ZM50 50H0V100A50 50 0 0 0 50 50Z",
    tags: "bauhaus flower leaf geometric tile mosaic plant growth",
    use: "tile to repeat, geometric flower accent",
  },
  {
    name: "quatrefoil",
    cat: "abstract",
    d: "M25 25A25 25 0 0 1 75 25A25 25 0 0 1 75 75A25 25 0 0 1 25 75A25 25 0 0 1 25 25Z",
    tags: "clover flower soft geometric luck moroccan",
    use: "soft backdrop behind a photo or an icon",
  },
  {
    name: "split circle",
    cat: "abstract",
    d: "M46 0A46 46 0 0 0 46 92ZM54 8A46 46 0 0 1 54 100Z",
    tags: "bauhaus half geometric balance contrast shift modern",
    use: "abstract mark for contrast, change or balance",
  },
  {
    name: "bowtie",
    cat: "abstract",
    d: "M0 5L50 50L0 95ZM100 5L50 50L100 95Z",
    tags: "hourglass triangles bauhaus geometric symmetry",
    use: "sharp geometric accent in a bauhaus layout",
  },
  {
    name: "steps",
    cat: "abstract",
    d: "M0 100V75H25V50H50V25H75V0H100V100Z",
    tags: "stairs growth progress level climb success ladder increase",
    use: "growth, progress or a corner block",
  },
  {
    name: "bars rising",
    cat: "abstract",
    d: [0, 1, 2, 3, 4].map((i) => rrect(i * 21, 80 - i * 20, 16, 20 + i * 20, 8)).join(""),
    tags: "chart growth sound music equalizer data increase business",
    use: "growth, music or data themed posters",
  },
  {
    name: "globe lines",
    cat: "abstract",
    d: `${circle(50, 50, 48)}M2 50H98M50 2V98M50 2C16 26 16 74 50 98M50 2C84 26 84 74 50 98M9 26C30 36 70 36 91 26M9 74C30 64 70 64 91 74`,
    tags: "world wireframe internet travel global network earth sphere",
    use: "global, internet or travel theme",
    stroke: true,
  },
  {
    name: "orbit",
    cat: "abstract",
    d: `M2 50A48 18 0 1 0 98 50A48 18 0 1 0 2 50ZM26 8.4A48 18 60 1 0 74 91.6A48 18 60 1 0 26 8.4ZM74 8.4A48 18 120 1 0 26 91.6A48 18 120 1 0 74 8.4Z${circle(50, 50, 5)}`,
    tags: "atom science physics space planet innovation technology",
    use: "science, technology or space theme",
    stroke: true,
  },
  {
    name: "spiral",
    cat: "abstract",
    d: spiral(4),
    tags: "swirl hypnotic coil vortex focus shell",
    use: "hypnotic centre piece or playful accent",
    stroke: true,
  },
  {
    name: "circles linked",
    cat: "abstract",
    d: `${circle(34, 50, 33)}${circle(66, 50, 33)}`,
    tags: "venn overlap together partnership teamwork union rings community",
    use: "partnership, teamwork or shared ground",
    stroke: true,
  },
  {
    name: "eye",
    cat: "abstract",
    d: `M0 50Q50 -4 100 50Q50 104 0 50Z${circle(50, 50, 22)}${circle(50, 50, 10)}`,
    tags: "vision see look watch focus view insight surreal",
    use: "vision, focus or surreal art poster",
    evenodd: true,
  },
  {
    name: "bolt",
    cat: "abstract",
    d: "M62 0L14 58H44L34 100L86 38H54Z",
    tags: "lightning energy power electric fast speed flash thunder sale",
    use: "energy, speed or a flash sale",
  },
  {
    name: "flame",
    cat: "abstract",
    d: "M54 0C58 20 84 34 84 64A34 34 0 0 1 16 64C16 48 24 38 32 30C32 42 36 48 42 50C38 30 42 12 54 0Z",
    tags: "fire hot trending spicy grill heat passion",
    use: "hot deal, trending, spicy food or passion",
  },
  {
    name: "twinkle",
    cat: "abstract",
    d: twinkle(4, 0.14),
    tags: "sparkle star shine magic clean new glitter",
    use: "soft star near a title, clean or new",
  },
  {
    name: "twinkle trio",
    cat: "abstract",
    d: `${twinkle(4, 0.14, 40, 58, 40)}${twinkle(4, 0.14, 82, 20, 17)}${twinkle(4, 0.14, 86, 82, 12)}`,
    tags: "sparkles stars shine magic clean glitter celebration",
    use: "scattered shine near a title or product",
  },
  {
    name: "star eight",
    cat: "abstract",
    d: twinkle(8, 0.34),
    tags: "sparkle flash compass shine premium",
    use: "bold modern accent or badge backdrop",
  },
  {
    name: "flower soft",
    cat: "abstract",
    d: lobes(8, 38),
    tags: "daisy cookie badge groovy retro seventies",
    use: "groovy badge or photo backdrop",
  },
  {
    name: "starburst thin",
    cat: "abstract",
    d: star(24, 24),
    tags: "flash explosion shine attention energy wow",
    use: "loud flash behind a word or price",
  },

  {
    name: "blob round",
    cat: "organic",
    d: smooth(around([44, 49, 50, 43, 40, 47, 50, 44, 41], 50, 50, 0.4), true),
    tags: "organic fluid pebble soft natural skincare",
    use: "calm backdrop behind a product or photo",
  },
  {
    name: "blob long",
    cat: "organic",
    d: "M8 58C4 40 18 24 38 26C56 28 60 14 78 18C96 22 102 44 92 60C82 76 66 66 50 76C34 86 12 78 8 58Z",
    tags: "organic fluid liquid soft puddle",
    use: "soft band behind a heading",
  },
  {
    name: "blob wild",
    cat: "organic",
    d: smooth(around([50, 40, 27, 44, 49, 38, 29, 47, 45, 30, 34], 50, 50), true),
    tags: "organic amoeba splat matisse cutout fluid art",
    use: "playful art print or matisse style cutout",
  },
  {
    name: "leaf cutout",
    cat: "organic",
    d: "M50 100C46 88 46 78 47 70C36 74 20 72 12 62C24 58 38 60 46 66C46 60 46 54 46 48C34 52 18 48 10 36C24 32 40 38 46 46C46 40 46 36 47 30C38 28 30 18 30 6C42 8 50 18 50 28C50 18 58 8 70 6C70 18 62 28 53 30C54 36 54 40 54 46C60 38 76 32 90 36C82 48 66 52 54 48C54 54 54 60 54 66C62 60 76 58 88 62C80 72 64 74 53 70C54 78 54 88 50 100Z",
    tags: "plant branch matisse nature botanical spa eco sustainability",
    use: "botanical accent, wellness or eco poster",
  },
  {
    name: "splash",
    cat: "organic",
    d: splat(7, 13, 25),
    tags: "splat paint ink water drop art messy",
    use: "paint or water splash behind a word",
  },
  {
    name: "drip",
    cat: "organic",
    d: "M0 0H100V34C96 34 96 46 92 46S88 38 84 38S80 78 74 78S68 44 62 44S58 58 54 58S50 40 45 40S41 96 34 96S27 42 22 42S18 62 13 62S8 36 4 36H0Z",
    tags: "melting paint slime chocolate icing honey halloween graffiti",
    use: "dripping top edge for food, art or halloween",
  },
  {
    name: "hills",
    cat: "organic",
    d: "M0 60C16 40 32 42 48 56C62 68 78 44 100 50V100H0Z",
    tags: "landscape ground nature mountain field wave footer",
    use: "ground along the bottom edge of a poster",
  },
  {
    name: "waves layered",
    cat: "organic",
    d: [0, 1, 2]
      .map((i) => {
        const y = (x: number) => 12 + i * 30 + 7 * Math.sin((x / 100) * TAU * 1.5 + i);
        return band(y, (x) => y(x) + 17, 4);
      })
      .join(""),
    tags: "sea ocean water beach flow summer swim",
    use: "sea, summer or calm background band",
  },
  {
    name: "checker circle",
    cat: "abstract",
    d: grid(12, 4, (c, r) =>
      (c + r) % 2 ? "" : sector(50 - r * 12.5, 37.5 - r * 12.5, c / 12, (c + 1) / 12),
    ),
    tags: "op art retro disco racing",
    use: "retro or music accent",
  },
];
