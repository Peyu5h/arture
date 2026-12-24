import { around, band, rough, smooth, taper } from "./curve";
import { lobes, splat } from "./forms";
import { circle, f, grid, star } from "./geo";
import type { Shape } from "./shapes";

// a loaded brush: many bristles that start and lift at slightly different places
const bristles = (count: number, seed: number, dry: number, full: number) => {
  const r = rough(seed);
  return Array.from({ length: count }, (_, i) => {
    const mid = Math.abs(i / (count - 1) - 0.5) * 2;
    const from = r() * 8 + mid ** 3 * 8;
    const to = 100 - r() * dry - mid ** 3 * 6;
    const y = 30 + (i * 40) / (count - 1) + r();
    const w = (40 / count) * full * (0.8 + r() * 0.4);
    const [a, b, lift] = [from + (to - from) * 0.12, to - (to - from) * 0.2, y - 4];
    return `M${f(from)} ${f(y)}C${f(a)} ${f(lift - w)} ${f(b)} ${f(lift - w)} ${f(to)} ${f(y - 1)}C${f(b)} ${f(lift + w)} ${f(a)} ${f(lift + w)} ${f(from)} ${f(y)}Z`;
  }).join("");
};
const enso = () => {
  const r = rough(11);
  return Array.from({ length: 9 }, (_, i) => {
    const [from, turn] = [0.62 + r() * 0.03, 0.86 + r() * 0.12];
    const pts = Array.from({ length: 13 }, (_, k): [number, number] => {
      const a = (from + (turn * k) / 12) * Math.PI * 2;
      const rad = 34 + i * 1.7 + 1.5 * Math.sin(a * 1.5);
      return [50 + rad * Math.cos(a), 50 + rad * Math.sin(a)];
    });
    return taper(pts, 2.2 + r() * 1.4, 0.2);
  }).join("");
};
// paper never tears straight: a slow drift with a fine ragged edge on top
const tear = (seed: number, base: number, sway = 5) => {
  const r = rough(seed);
  const jag = Array.from({ length: 101 }, () => (r() - 0.5) * 2.6);
  return (x: number) =>
    base +
    sway * 0.6 * Math.sin(x / 9 + seed) +
    sway * 0.4 * Math.sin(x / 3.7) +
    jag[Math.round(x)]!;
};
const coil = (loops: number) =>
  smooth(
    Array.from({ length: loops * 10 + 1 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      return [10 + (i / (loops * 10)) * 80 + 11 * Math.cos(a), 50 + 20 * Math.sin(a)];
    }),
  );
const zig = (count: number) =>
  smooth(
    Array.from({ length: count }, (_, i): [number, number] => {
      const t = i / (count - 1);
      return i % 2 ? [10 + t * 84, 10 + t * 26] : [4 + t * 72, 66 + t * 26];
    }),
  );

// marks made by hand: brushes, paper edges, scribbles and drawn arrows
export const STROKES: Shape[] = [
  {
    name: "brush dry",
    cat: "brush",
    d: bristles(26, 5, 34, 1.5),
    tags: "paint stroke grunge texture banner sale headline",
    use: "painted band behind a headline or price",
  },
  {
    name: "brush bold",
    cat: "brush",
    d: bristles(14, 23, 8, 2.9),
    tags: "paint stroke marker label banner headline",
    use: "solid painted label behind white text",
  },
  {
    name: "brush swoosh",
    cat: "brush",
    d: taper(
      [
        [2, 74],
        [22, 58],
        [46, 50],
        [70, 44],
        [98, 22],
      ],
      20,
      0.05,
    ),
    tags: "paint stroke calligraphy speed motion dynamic",
    use: "dynamic sweep under a title or product",
  },
  {
    name: "brush circle",
    cat: "brush",
    d: enso(),
    tags: "enso zen ink ring round paint calm meditation frame",
    use: "zen ring around a word, logo or photo",
  },
  {
    name: "highlighter",
    cat: "brush",
    d: "M3 34L95 28C98 34 96 42 98 50C99 58 97 64 97 70L6 74C3 68 5 60 3 52C1 46 4 40 3 34Z",
    tags: "marker highlight study notes emphasis",
    use: "marker behind the key words of a sentence",
  },
  {
    name: "torn paper",
    cat: "paper",
    d: band(tear(3, 22), tear(8, 78), 1),
    tags: "ripped edge collage scrapbook note strip banner",
    use: "collage strip behind a headline or quote",
  },
  {
    name: "torn edge",
    cat: "paper",
    d: band(() => 0, tear(6, 74, 9), 1),
    tags: "ripped paper collage header reveal",
    use: "ripped top layer over a photo or a second colour",
  },
  {
    name: "paper note",
    cat: "paper",
    d: "M4 4H96V68H68V96H4ZM74 74H96L74 96Z",
    tags: "sticky note memo reminder folded corner office school",
    use: "note, tip or reminder with short text",
  },
  {
    name: "tape",
    cat: "paper",
    d: `M4 34${"l3 3.2l-3 3.2".repeat(5)}H96${"l-3 -3.2l3 -3.2".repeat(5)}Z`,
    tags: "washi scrapbook sticky collage polaroid",
    use: "holds a photo or a note in a collage",
  },
  {
    name: "receipt",
    cat: "paper",
    d: `M16 2H84V94${"l-5.667 -6l-5.667 6".repeat(6)}Z`,
    tags: "bill invoice shop price paper money ticket",
    use: "price list, menu or invoice themed post",
  },
  {
    name: "splatter",
    cat: "brush",
    d: splat(41, 7, 15),
    tags: "paint spray ink grunge drops art messy street",
    use: "ink or paint spray for art and music posters",
  },

  {
    name: "scribble",
    cat: "brush",
    d: zig(15),
    tags: "hatch pencil crayon sketch hand drawn doodle fill kids",
    use: "hand drawn shading behind a word or photo",
    stroke: true,
  },
  {
    name: "coil line",
    cat: "decoration",
    d: coil(4),
    tags: "loops squiggle doodle hand drawn spring playful kids",
    use: "playful line under a heading",
    stroke: true,
  },
  {
    name: "underline double",
    cat: "decoration",
    d: "M4 44C34 36 66 36 96 42C70 44 42 50 22 60C46 56 66 56 84 60",
    tags: "hand drawn emphasis highlight sketch",
    use: "quick double underline for one key word",
    stroke: true,
  },
  {
    name: "spark lines",
    cat: "decoration",
    d: "M50 4V46M14 18L34 54M86 18L66 54M2 62L24 78M98 62L76 78",
    tags: "attention surprise wow shine hand drawn doodle idea emphasis",
    use: "draws attention to a word or an object",
    stroke: true,
  },
  {
    name: "crown doodle",
    cat: "decoration",
    d: "M10 82L6 28C16 40 24 46 32 50C38 36 44 26 50 12C56 26 62 36 68 50C76 46 84 40 94 28L90 82C64 76 36 76 10 82Z",
    tags: "king queen royal premium luxury best winner hand drawn",
    use: "crown on a letter, a face or a best seller",
    stroke: true,
  },
  {
    name: "heart doodle",
    cat: "decoration",
    d: "M52 90C26 72 6 52 8 30C10 10 36 6 48 30C56 4 88 4 92 28C94 50 72 70 46 94",
    tags: "love valentine hand drawn sketch wedding romantic",
    use: "hand drawn love note, valentine or thank you",
    stroke: true,
  },
  {
    name: "star doodle",
    cat: "decoration",
    d: "M50 6C56 24 60 32 64 38C74 38 84 38 96 40C86 48 78 54 72 60C76 72 80 82 82 94C72 86 62 80 52 74C42 80 30 88 20 92C24 80 28 70 30 60C22 54 14 48 4 40C16 38 26 38 36 38C42 28 46 18 50 6Z",
    tags: "hand drawn sketch rating favourite kids",
    use: "hand drawn rating or kids poster accent",
    stroke: true,
  },

  {
    name: "arrow loop",
    cat: "arrow",
    d: "M6 34C24 62 58 74 60 48C61 30 38 32 42 52C46 72 70 76 92 60M74 56L93 59L86 78",
    tags: "curly hand drawn point playful doodle",
    use: "playful pointer from a note to a detail",
    stroke: true,
  },
  {
    name: "arrow swoop",
    cat: "arrow",
    d: "M12 6C6 46 28 82 78 80M60 62L80 80L62 97",
    tags: "curved down point hand drawn",
    use: "points down to a button or a price",
    stroke: true,
  },
  {
    name: "arrow diagonal",
    cat: "arrow",
    d: "M22 4H96V78H74V42L18 98L2 82L58 26H22Z",
    tags: "up right external growth increase launch forward bold",
    use: "bold modern pointer, growth or a link out",
  },
  {
    name: "arrow brush",
    cat: "arrow",
    d: `${taper(
      [
        [4, 58],
        [28, 46],
        [56, 44],
        [90, 50],
      ],
      15,
      0.3,
    )}${taper(
      [
        [62, 18],
        [78, 34],
        [95, 51],
        [76, 66],
        [58, 84],
      ],
      13,
      0.25,
    )}`,
    tags: "paint ink bold point stroke",
    use: "painted pointer with energy",
  },
  {
    name: "arrow zigzag",
    cat: "arrow",
    d: "M4 84L30 50L48 66L90 18M64 16L92 15L92 44",
    tags: "growth trend chart increase sales finance rise",
    use: "rising trend, sales or finance",
    stroke: true,
  },

  {
    name: "burst comic",
    cat: "callout",
    d: "M50 2L58 22L76 6L74 28L98 22L82 42L99 54L78 60L88 82L66 74L62 98L48 78L30 94L30 72L6 80L18 60L1 46L22 40L10 18L34 26Z",
    tags: "pow bang boom comic explosion sale shout wow",
    use: "loud shout, wow or a comic style offer",
  },
  {
    name: "speech wide",
    cat: "callout",
    d: "M27 20H73A27 27 0 0 1 73 74H56L38 92V74H27A27 27 0 0 1 27 20Z",
    tags: "chat message bubble talk communication social",
    use: "chat bubble with one line of text",
  },

  {
    name: "frame photo",
    cat: "frame",
    d: "M8 2H92V98H8ZM15 9V76H85V9Z",
    tags: "polaroid instant picture memory travel scrapbook photography",
    use: "instant photo frame with room for a caption",
    evenodd: true,
  },
  {
    name: "frame film",
    cat: "frame",
    d: `M0 12H100V88H0ZM8 26V74H92V26Z${grid(9, 2, (c, r) => `M${4 + c * 10.8} ${r ? 78 : 16}v6h5v-6Z`)}`,
    tags: "movie cinema strip reel video camera",
    use: "movie night, video or photo strip",
    evenodd: true,
  },
  {
    name: "frame scallop",
    cat: "frame",
    d: `${lobes(18, 43)}${circle(50, 50, 38)}`,
    tags: "round border cute retro badge portrait",
    use: "friendly border around a portrait or logo",
    evenodd: true,
  },
  {
    name: "frame deco",
    cat: "frame",
    d: "M18 4H82M18 96H82M4 18V82M96 18V82M4 18H18V4M82 4V18H96M96 82H82V96M18 96V82H4M12 26V74M88 26V74M26 12H74M26 88H74",
    tags: "art deco gatsby border luxury vintage elegant invitation",
    use: "elegant invitation, menu or luxury label",
    stroke: true,
  },
  {
    name: "frame blob",
    cat: "frame",
    d: `${smooth(around([44, 49, 50, 43, 40, 47, 50, 44, 41], 50, 50, 0.4), true)}${smooth(around([34, 38, 37, 35, 31, 36, 40, 34, 30], 50, 50, 0.6), true)}`,
    tags: "organic border fluid soft portrait photo",
    use: "loose border around a portrait or product",
    evenodd: true,
  },

  {
    name: "halftone fade",
    cat: "pattern",
    d: grid(11, 11, (c, r) => {
      const size = 4.6 - Math.hypot(c - 5, r - 5) * 0.75;
      return size > 0.4 ? circle(5 + c * 9, 5 + r * 9, size) : "";
    }),
    tags: "dots retro print comic pop art sphere gradient",
    use: "pop art spot behind a face or product",
  },
  {
    name: "grid lines",
    cat: "pattern",
    d: Array.from({ length: 6 }, (_, i) => `M${i * 20} 0V100M0 ${i * 20}H100`).join(""),
    tags: "graph paper tech blueprint notebook math architecture",
    use: "tech, blueprint or notebook background",
    stroke: true,
  },
  {
    name: "plus grid",
    cat: "pattern",
    d: grid(5, 5, (c, r) => `M${10 + c * 20} ${5 + r * 20}v10M${5 + c * 20} ${10 + r * 20}h10`),
    tags: "crosses swiss tech medical texture",
    use: "quiet technical texture in an empty corner",
    stroke: true,
  },
  {
    name: "wave lines",
    cat: "pattern",
    d: grid(1, 7, (_, r) => `M0 ${8 + r * 14}q12.5 -12 25 0t25 0t25 0t25 0`),
    tags: "water sea ocean texture flow river",
    use: "water or calm flowing texture",
    stroke: true,
  },
  {
    name: "scales",
    cat: "pattern",
    d: grid(4, 6, (c, r) =>
      [12.5, 5]
        .map((k) => `M${f(c * 25 + 12.5 - k)} ${16 + r * 16}a${k} ${k} 0 0 1 ${2 * k} 0`)
        .join(""),
    ),
    tags: "seigaiha japanese waves fish mermaid sea texture",
    use: "sea or japanese style texture",
    stroke: true,
  },
  {
    name: "triangle grid",
    cat: "pattern",
    d: grid(5, 5, (c, r) => `M${c * 20 + 2} ${r * 20 + 18}h16l${(c + r) % 2 ? 0 : -16} -16Z`),
    tags: "bauhaus geometric mosaic tile texture memphis",
    use: "geometric or memphis style texture",
  },
  {
    name: "contour lines",
    cat: "pattern",
    d: [46, 37, 28, 19, 10]
      .map((r, i) =>
        smooth(
          around(
            [r, r * 0.9, r * 1.04, r * 0.78, r * 0.94, r * 1.08, r * 0.8],
            50 + i,
            50 - i * 1.5,
            i * 0.12,
          ),
          true,
        ),
      )
      .join(""),
    tags: "topographic map terrain hiking outdoor mountain wood",
    use: "outdoor, map or natural texture",
    stroke: true,
  },
  {
    name: "terrazzo",
    cat: "pattern",
    d: (() => {
      const r = rough(77);
      return grid(5, 5, (c, k) => {
        const radii = Array.from({ length: 5 }, () => 3 + r() * 5);
        const p = around(
          radii,
          10 + c * 20 + (r() - 0.5) * 6,
          10 + k * 20 + (r() - 0.5) * 6,
          r() * 6,
        );
        return `M${p.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;
      });
    })(),
    tags: "confetti stone memphis interior chips texture",
    use: "playful interior or cafe style texture",
  },
  {
    name: "stars scattered",
    cat: "pattern",
    d: (
      [
        [18, 20, 11],
        [58, 12, 6],
        [84, 30, 12],
        [42, 46, 9],
        [12, 66, 7],
        [70, 66, 8],
        [36, 86, 11],
        [90, 88, 7],
      ] as const
    )
      .map(([x, y, r]) => star(5, r * 0.4, r, x, y))
      .join(""),
    tags: "night sky magic kids christmas celebration dream",
    use: "night sky, kids or holiday background",
  },
];
