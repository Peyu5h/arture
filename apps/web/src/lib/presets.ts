// the small build of zod: this runs before anything can be shown
import * as z from "zod/mini";

export const UNITS = ["px", "mm", "cm", "in"] as const;
export type Unit = (typeof UNITS)[number];
const PER_INCH = { mm: 25.4, cm: 2.54, in: 1 };
// a css pixel is a 96th of an inch, which is also what a page without a known print size gets
export const PPI = 96;
export const MIN = 16;
export const MAX = 8000;
export const inPx = (v: number, unit: Unit, ppi = PPI) =>
  Math.round(unit === "px" ? v : (v / PER_INCH[unit]) * ppi);
export const fromPx = (px: number, unit: Unit, ppi = PPI) =>
  unit === "px" ? Math.round(px) : Math.round((px / ppi) * PER_INCH[unit] * 100) / 100;

export type Size = {
  id: string;
  name: string;
  w: number;
  h: number;
  // on paper, and how many pixels an inch of it has
  print?: { w: number; h: number; unit: "mm" | "in"; ppi: number };
  // the parts an app draws over
  over?: "story" | "video" | "cover";
};

const px = (id: string, name: string, w: number, h: number, over?: Size["over"]): Size => ({
  id,
  name,
  w,
  h,
  ...(over && { over }),
});
const paper = (
  id: string,
  name: string,
  w: number,
  h: number,
  unit: "mm" | "in",
  ppi = PPI,
): Size => ({
  id,
  name,
  w: inPx(w, unit, ppi),
  h: inPx(h, unit, ppi),
  print: { w, h, unit, ppi },
});

export const GROUPS = {
  Social: [
    px("post", "Post", 1080, 1080),
    px("portrait", "Portrait post", 1080, 1350),
    px("story", "Story or reel", 1080, 1920, "story"),
    px("pin", "Tall pin", 1000, 1500),
    px("link", "Link picture", 1200, 628),
    px("thumbnail", "Video thumbnail", 1280, 720, "video"),
    px("cover", "Profile cover", 1584, 396, "cover"),
    px("header", "Page header", 1500, 500),
  ],
  // small things have more pixels to an inch, so they are as easy to work on as a large one
  Print: [
    paper("a4", "A4", 210, 297, "mm"),
    paper("letter", "Letter", 8.5, 11, "in"),
    paper("a5", "A5 flyer", 148, 210, "mm", 192),
    paper("a3", "A3 poster", 297, 420, "mm"),
    paper("large", "Large poster", 18, 24, "in"),
    paper("invite", "Invitation", 5, 7, "in", 250),
    paper("postcard", "Postcard", 148, 105, "mm", 300),
    paper("card", "Business card", 3.5, 2, "in", 300),
  ],
  Slides: [
    px("wide", "Widescreen", 1920, 1080),
    px("classic", "Classic", 1440, 1080),
    px("upright", "Upright", 1080, 1920),
  ],
  Ads: [
    px("billboard", "Billboard", 970, 250),
    px("leaderboard", "Leaderboard", 728, 90),
    px("rectangle", "Rectangle", 300, 250),
    px("half", "Half page", 300, 600),
    px("skyscraper", "Skyscraper", 160, 600),
  ],
} satisfies Record<string, Size[]>;
export type Group = keyof typeof GROUPS;
export const SIZES: Size[] = Object.values(GROUPS).flat();
const pick = (...ids: string[]) => ids.map((id) => SIZES.find((s) => s.id === id)!);
export const POPULAR = pick("post", "story", "portrait", "a4", "a3", "thumbnail", "card", "invite");
export const VIDEO_SIZES: Size[] = [
  px("reel", "Reel or story", 1080, 1920, "story"),
  px("feed", "Feed", 1080, 1350),
  px("square", "Square", 1080, 1080),
  px("wide", "Widescreen", 1920, 1080, "video"),
];

// what printers trim off around the page
export const BLEED = 3;
export const turned = (s: Size): Size => ({
  ...s,
  w: s.h,
  h: s.w,
  ...(s.print && { print: { ...s.print, w: s.print.h, h: s.print.w } }),
});
export function withBleed(s: Size): Size {
  if (!s.print) return s;
  const { unit, ppi } = s.print;
  // an eighth of an inch where inches are used
  const more = 2 * (unit === "mm" ? BLEED : 0.125);
  return paper(s.id, s.name, s.print.w + more, s.print.h + more, unit, ppi);
}

// how a page prints, read from its size alone: pixels to an inch, and the bleed around it
export function printOf(w: number, h: number) {
  for (const s of GROUPS.Print)
    for (const flat of [s, turned(s)]) {
      const ppi = s.print!.ppi;
      if (flat.w === w && flat.h === h) return { ppi, bleed: 0 };
      const full = withBleed(flat);
      if (full.w === w && full.h === h) return { ppi, bleed: (w - flat.w) / 2 };
    }
  return { ppi: PPI, bleed: 0 };
}

export const sizeText = ({ w, h, print }: Pick<Size, "w" | "h" | "print">) =>
  print ? `${print.w} × ${print.h} ${print.unit}` : `${w} × ${h}`;

const RATIOS = "1:1 4:5 5:4 9:16 16:9 4:3 3:4 2:3 3:2 5:7 7:5 7:4 4:7 3:1 4:1 1:2 6:5".split(" ");
// the proportion people know a page by, or the nearest thing to it
export function ratioOf(w: number, h: number) {
  const known = RATIOS.find((r) => {
    const [a, b] = r.split(":").map(Number);
    return Math.abs((w / h / a!) * b! - 1) < 0.005;
  });
  const plain = (n: number) => String(Math.round(n * 10) / 10);
  return known ?? (w > h ? `${plain(w / h)}:1` : `1:${plain(h / w)}`);
}

const Own = z.object({ w: z.number(), h: z.number(), unit: z.enum(UNITS) });
export type OwnSize = z.infer<typeof Own>;
const KEY = "arture:sizes";
// sizes somebody typed in, the latest first
export const ownSizes = {
  list(): OwnSize[] {
    try {
      return z.array(Own).parse(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
    } catch {
      return [];
    }
  },
  add(s: OwnSize) {
    const rest = ownSizes.list().filter((o) => o.w !== s.w || o.h !== s.h || o.unit !== s.unit);
    localStorage.setItem(KEY, JSON.stringify([s, ...rest].slice(0, 6)));
  },
};
