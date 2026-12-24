import { FORMS } from "./forms";
import { circle, polygon, rrect, scallop, stamp, star } from "./geo";
import { MARKS } from "./marks";
import { MOTIFS } from "./motifs";
import { STROKES } from "./strokes";

export const SHAPE_CATS = [
  "basic",
  "abstract",
  "organic",
  "brush",
  "paper",
  "badge",
  "frame",
  "divider",
  "arrow",
  "callout",
  "nature",
  "ornament",
  "decoration",
  "pattern",
] as const;
export type ShapeCat = (typeof SHAPE_CATS)[number];

// our own shape library, drawn in a 100 by 100 box. tags are search words; use says
// where a designer (or the agent) would reach for it
export type Shape = {
  name: string;
  cat: ShapeCat;
  d: string;
  tags: string;
  use: string;
  stroke?: boolean;
  evenodd?: boolean;
};

const CORE: Shape[] = [
  {
    name: "circle",
    cat: "basic",
    d: circle(50, 50, 50),
    tags: "round dot disc",
    use: "backdrop behind a photo, a number or an icon",
  },
  {
    name: "rounded square",
    cat: "basic",
    d: rrect(0, 0, 100, 100, 18),
    tags: "card tile squircle",
    use: "card or tile behind text",
  },
  {
    name: "triangle",
    cat: "basic",
    d: "M50 4L96 92H4Z",
    tags: "polygon geometry",
    use: "geometric accent, play button",
  },
  {
    name: "right triangle",
    cat: "basic",
    d: "M0 0V100H100Z",
    tags: "corner wedge geometry",
    use: "corner block on a poster edge",
  },
  {
    name: "diamond",
    cat: "basic",
    d: "M50 0L100 50L50 100L0 50Z",
    tags: "rhombus geometry",
    use: "bullet, small accent, neutral symbol",
  },
  {
    name: "parallelogram",
    cat: "basic",
    d: "M25 10H100L75 90H0Z",
    tags: "slant skew band",
    use: "slanted band behind a heading or price",
  },
  {
    name: "trapezoid",
    cat: "basic",
    d: "M20 15H80L100 85H0Z",
    tags: "geometry base",
    use: "base or stand under an object",
  },
  {
    name: "pentagon",
    cat: "basic",
    d: polygon(5),
    tags: "polygon geometry",
    use: "neutral candidate symbol, accent",
  },
  {
    name: "hexagon",
    cat: "basic",
    d: polygon(6, 0),
    tags: "polygon honeycomb geometry",
    use: "tech or science accent, icon backdrop",
  },
  {
    name: "octagon",
    cat: "basic",
    d: polygon(8, Math.PI / 8),
    tags: "polygon stop geometry warning danger",
    use: "stop or warning sign",
  },
  {
    name: "arch",
    cat: "basic",
    d: "M0 100V50A50 50 0 0 1 100 50V100Z",
    tags: "door window portal",
    use: "frame for a photo or product, doorway",
  },
  {
    name: "half circle",
    cat: "basic",
    d: "M0 75A50 50 0 0 1 100 75Z",
    tags: "semicircle sunrise dome",
    use: "sunrise, dome, top of an arch",
  },
  {
    name: "quarter circle",
    cat: "basic",
    d: "M0 0A100 100 0 0 1 100 100H0Z",
    tags: "corner bauhaus",
    use: "corner block, bauhaus composition",
  },
  {
    name: "ring",
    cat: "basic",
    d: `${circle(50, 50, 50)}${circle(50, 50, 25)}`,
    tags: "donut circle",
    use: "frame around a number, progress mark",
    evenodd: true,
  },
  {
    name: "pill",
    cat: "basic",
    d: "M25 25h50a25 25 0 0 1 0 50h-50a25 25 0 0 1 0-50Z",
    tags: "capsule button chip",
    use: "button, chip or label behind short text",
  },
  {
    name: "cross",
    cat: "basic",
    d: "M35 0h30v35h35v30h-35v35h-30v-35h-35v-30h35Z",
    tags: "plus add medical health hospital pharmacy",
    use: "plus sign, health or add",
  },
  {
    name: "cross x",
    cat: "basic",
    d: "M20 6L50 36L80 6L94 20L64 50L94 80L80 94L50 64L20 94L6 80L36 50L6 20Z",
    tags: "close multiply no",
    use: "wrong, closed or not allowed",
  },

  {
    name: "star",
    cat: "badge",
    d: star(5, 20),
    tags: "rating favourite success victory best",
    use: "rating, highlight, neutral candidate symbol",
  },
  { name: "star six", cat: "badge", d: star(6, 28), tags: "rating", use: "accent star" },
  {
    name: "burst",
    cat: "badge",
    d: star(12, 38),
    tags: "badge sale sticker starburst offer",
    use: "sale or price badge with text on top",
  },
  {
    name: "burst sharp",
    cat: "badge",
    d: star(20, 40),
    tags: "badge sale sticker starburst seal",
    use: "loud discount badge",
  },
  {
    name: "sparkle",
    cat: "badge",
    d: star(4, 12),
    tags: "twinkle shine new",
    use: "small shine near a title, new item",
  },
  {
    name: "asterisk",
    cat: "badge",
    d: star(8, 10),
    tags: "star note",
    use: "footnote or decorative star",
  },
  {
    name: "scallop badge",
    cat: "badge",
    d: scallop(14, 4),
    tags: "badge seal sticker stamp",
    use: "price or offer badge, quality seal",
  },
  {
    name: "seal ring",
    cat: "badge",
    d: `${scallop(18, 3)}${circle(50, 50, 38)}${circle(50, 50, 33)}`,
    tags: "badge seal certified stamp guarantee",
    use: "certified, guarantee or award seal",
    evenodd: true,
  },
  {
    name: "rosette",
    cat: "badge",
    d: `${scallop(16, 3, 36, 50, 38)}M36 64L24 98L37 91L45 100L50 70ZM64 64L76 98L63 91L55 100L50 70Z`,
    tags: "award prize winner medal victory achievement",
    use: "award, winner or first prize",
  },
  {
    name: "shield",
    cat: "badge",
    d: "M50 2L92 16V48C92 74 74 90 50 98C26 90 8 74 8 48V16Z",
    tags: "security trust crest safe protection insurance cyber",
    use: "trust, safety, crest behind initials",
  },
  {
    name: "tag",
    cat: "badge",
    d: "M4 30L30 4h60a6 6 0 0 1 6 6v80a6 6 0 0 1-6 6H30L4 70Z",
    tags: "label price sale discount shop money",
    use: "price label pointing at a product",
  },
  {
    name: "price tag",
    cat: "badge",
    d: `M50 2L86 30V92a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6V30Z${circle(50, 28, 7)}`,
    tags: "label price hanging rupee",
    use: "hanging price tag with the price inside",
    evenodd: true,
  },
  {
    name: "ribbon",
    cat: "badge",
    d: "M0 20h100l-14 30 14 30H0l14-30Z",
    tags: "banner label",
    use: "label band behind a short heading",
  },
  {
    name: "ribbon banner",
    cat: "badge",
    d: "M14 26H86V66H14ZM0 40H22V80H0L8 60ZM78 40H100L92 60L100 80H78Z",
    tags: "banner label folded scroll",
    use: "folded banner behind a title or offer",
  },
  {
    name: "ticket",
    cat: "badge",
    d: "M0 0H100V40A10 10 0 0 0 100 60V100H0V60A10 10 0 0 0 0 40Z",
    tags: "coupon pass entry voucher discount concert cinema",
    use: "coupon, entry pass or voucher",
  },
  {
    name: "stamp",
    cat: "badge",
    d: stamp(8),
    tags: "postage perforated postcard",
    use: "postage stamp frame behind a small picture",
  },
];

export const SHAPES: Shape[] = [...CORE, ...FORMS, ...STROKES, ...MARKS, ...MOTIFS];
