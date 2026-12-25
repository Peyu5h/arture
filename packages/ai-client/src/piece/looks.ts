import type { FACES } from "../faces";
import type { PieceKind } from "./kinds";

export type Look = {
  id: string;
  name: string;
  // ground, ink, accent
  colours: [string, string, string];
  // the face of the title and of the facts
  face: (typeof FACES)[number]["family"];
  text: (typeof FACES)[number]["family"];
  // for the small preview: a shape of the library and where it stands on a page of 100 by 130
  shape: string;
  at: [x: number, y: number, w: number, h: number];
  // where the title stands on it, from the top, and whether everything is centred
  title: number;
  left?: true;
  // starts from a photo
  photo?: true;
};

const INVITE: Look[] = [
  {
    id: "botanical",
    name: "Botanical",
    colours: ["#f5f0e4", "#2f3b2c", "#7d8f5f"],
    face: "Cormorant Garamond",
    text: "Lora",
    shape: "leaf",
    at: [-14, -22, 72, 72],
    title: 66,
    photo: true,
  },
  {
    id: "arch",
    name: "Arch window",
    colours: ["#efd9cd", "#5a2a27", "#b4553f"],
    face: "Playfair Display",
    text: "DM Sans",
    shape: "arch",
    at: [24, 8, 52, 54],
    title: 84,
    photo: true,
  },
  {
    id: "evening",
    name: "Evening",
    colours: ["#14261f", "#f3e7cf", "#d9b36c"],
    face: "Instrument Serif",
    text: "Figtree",
    shape: "crescent moon",
    at: [58, 10, 26, 26],
    title: 58,
    photo: true,
  },
  {
    id: "letters",
    name: "Big letters",
    colours: ["#f3efe6", "#c8371e", "#1d1d1b"],
    face: "Fraunces",
    text: "Work Sans",
    shape: "flower",
    at: [58, 86, 34, 34],
    title: 24,
    left: true,
  },
];
const PARTY: Look[] = [
  {
    id: "shapes",
    name: "Party shapes",
    colours: ["#ffd23f", "#1c1b2e", "#ee4266"],
    face: "Bricolage Grotesque",
    text: "Outfit",
    shape: "bunting",
    at: [0, -6, 100, 46],
    title: 62,
  },
  {
    id: "star",
    name: "The star",
    colours: ["#bfe3d0", "#173b2f", "#ff7043"],
    face: "Unbounded",
    text: "Outfit",
    shape: "sun",
    at: [16, 46, 68, 68],
    title: 18,
    photo: true,
  },
  {
    id: "cake",
    name: "Cake",
    colours: ["#f9d5d3", "#7a1f2b", "#e4572e"],
    face: "Pacifico",
    text: "DM Sans",
    shape: "heart",
    at: [30, 72, 40, 40],
    title: 28,
    photo: true,
  },
  {
    id: "grown",
    name: "Grown up",
    colours: ["#1b1a1f", "#f4ead7", "#c99a3f"],
    face: "Abril Fatface",
    text: "Figtree",
    shape: "confetti",
    at: [0, 0, 100, 60],
    title: 74,
  },
];
const POSTER: Look[] = [
  {
    id: "loud",
    name: "Loud type",
    colours: ["#f2c230", "#17130f", "#d7352b"],
    face: "Anton",
    text: "Archivo",
    shape: "burst",
    at: [54, 78, 38, 38],
    title: 20,
    left: true,
    photo: true,
  },
  {
    id: "full",
    name: "Full photo",
    colours: ["#15201d", "#fbf4e6", "#f0a43a"],
    face: "Instrument Serif",
    text: "Figtree",
    shape: "sun",
    at: [20, 26, 60, 60],
    title: 100,
    left: true,
    photo: true,
  },
  {
    id: "cut",
    name: "Cut-out",
    colours: ["#e8472b", "#fff3dc", "#17130f"],
    face: "Archivo Black",
    text: "Archivo",
    shape: "blob soft",
    at: [18, 44, 66, 66],
    title: 20,
    photo: true,
  },
  {
    id: "drawn",
    name: "Drawn",
    colours: ["#f4e9d3", "#1f3a5f", "#e2703a"],
    face: "Bricolage Grotesque",
    text: "Work Sans",
    shape: "sunset stripes",
    at: [10, 46, 80, 80],
    title: 18,
  },
];
const MENU: Look[] = [
  {
    id: "classic",
    name: "Classic",
    colours: ["#f7f1e5", "#2b2420", "#9c3d24"],
    face: "DM Serif Display",
    text: "Lora",
    shape: "divider flourish",
    at: [30, 26, 40, 20],
    title: 20,
  },
  {
    id: "side",
    name: "Photo at the side",
    colours: ["#efe4d2", "#33241b", "#b5562c"],
    face: "Instrument Serif",
    text: "DM Sans",
    shape: "half circle",
    at: [62, 8, 60, 110],
    title: 22,
    left: true,
    photo: true,
  },
  {
    id: "board",
    name: "Dark board",
    colours: ["#1e2422", "#f4ecd8", "#e9a23b"],
    face: "Big Shoulders Display",
    text: "Work Sans",
    shape: "steps",
    at: [66, 6, 28, 28],
    title: 22,
    left: true,
  },
  {
    id: "colour",
    name: "Colour",
    colours: ["#f7b9c4", "#a11d2e", "#1f4d3a"],
    face: "Fraunces",
    text: "Outfit",
    shape: "checker",
    at: [0, 108, 100, 24],
    title: 22,
  },
];
const PLAIN: Look[] = [
  {
    id: "quiet",
    name: "Quiet",
    colours: ["#f6f4ef", "#1a1a1a", "#b4472c"],
    face: "Instrument Serif",
    text: "Geist",
    shape: "circle",
    at: [66, 92, 14, 14],
    title: 30,
    left: true,
  },
  {
    id: "field",
    name: "One colour",
    colours: ["#1f4d3a", "#f5efdf", "#f0b429"],
    face: "Bricolage Grotesque",
    text: "DM Sans",
    shape: "quarter circle",
    at: [44, 74, 58, 58],
    title: 26,
    left: true,
  },
  {
    id: "swiss",
    name: "Swiss",
    colours: ["#ffffff", "#111111", "#e0311f"],
    face: "Archivo",
    text: "Archivo",
    shape: "rounded square",
    at: [8, 84, 24, 24],
    title: 24,
    left: true,
  },
];
const FORMAL: Look[] = [
  {
    id: "frame",
    name: "Fine frame",
    colours: ["#fbf7ec", "#1f2d3d", "#a9823c"],
    face: "Playfair Display",
    text: "EB Garamond",
    shape: "frame double",
    at: [5, 5, 90, 120],
    title: 60,
  },
  {
    id: "seal",
    name: "Seal",
    colours: ["#f3f0e8", "#14342b", "#c2452d"],
    face: "Cormorant Garamond",
    text: "Figtree",
    shape: "seal ring",
    at: [36, 84, 28, 28],
    title: 44,
  },
  {
    id: "modern",
    name: "Modern",
    colours: ["#f4c64e", "#1b1b1b", "#d9402a"],
    face: "Syne",
    text: "Manrope",
    shape: "quarter rings",
    at: [52, 72, 60, 60],
    title: 28,
    left: true,
  },
];

export const LOOKS: Record<PieceKind, Look[]> = {
  wedding: INVITE,
  invite: INVITE,
  birthday: PARTY,
  event: POSTER,
  shop: POSTER,
  job: POSTER,
  property: POSTER,
  product: POSTER,
  menu: MENU,
  card: PLAIN,
  resume: PLAIN,
  certificate: FORMAL,
};

const BARE =
  /\b(?:only (?:type|text|words)|(?:type|text|words) only|typographic|no (?:photo|image|picture)s?|illustrat\w*|draw(?:n|ing)|hand.?drawn)\b/i;
const PHOTO = /\b(?:photo|photograph|picture|cut.?out)s?\b/i;

// real food, tools and rooms sell better than drawn ones, so a poster is drawn only when asked
const REAL = new Set<PieceKind>(["shop", "job", "property", "product"]);

// one of them when nobody picked: what the words ask for, else each request gets its own
export function lookFor(kind: PieceKind, text: string): Look {
  const all = LOOKS[kind];
  const fit = BARE.test(text)
    ? all.filter((l) => !l.photo)
    : PHOTO.test(text) || REAL.has(kind)
      ? all.filter((l) => l.photo)
      : all;
  const from = fit.length ? fit : all;
  let n = 0;
  for (const c of text) n = (n * 31 + c.codePointAt(0)!) >>> 0;
  return from[n % from.length]!;
}

type Size = { w: number; h: number };
const TALL = { w: 1080, h: 1350 };
const INVITED = { w: 1250, h: 1750 };
const SHEET = { w: 1240, h: 1754 };
const SIZES: Record<PieceKind, Size> = {
  wedding: INVITED,
  birthday: INVITED,
  invite: INVITED,
  event: TALL,
  shop: TALL,
  job: TALL,
  property: TALL,
  product: TALL,
  menu: SHEET,
  resume: SHEET,
  card: { w: 1050, h: 600 },
  certificate: { w: 1754, h: 1240 },
};

// a size nobody chose: the one every design starts with, or one that a piece was given here
export const isOurs = ({ w, h }: Size) =>
  [{ w: 1080, h: 1080 }, ...Object.values(SIZES)].some((s) => s.w === w && s.h === h);

// the shape a piece has in the world, unless the words name another
export function sizeOf(kind: PieceKind, text: string): Size {
  if (/\b(?:story|stories|reel)\b/i.test(text)) return { w: 1080, h: 1920 };
  if (/\b(?:square|instagram post|insta post)\b/i.test(text)) return { w: 1080, h: 1080 };
  if (/\b(?:banner|cover|landscape|horizontal)\b/i.test(text)) return { w: 1920, h: 1080 };
  if (/\b(?:flyer|flier|leaflet|handbill|a4)\b/i.test(text)) return SHEET;
  return SIZES[kind];
}
