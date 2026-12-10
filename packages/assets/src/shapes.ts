// our own shape library, drawn in a 100 by 100 box; generated where geometry allows
export type Shape = { name: string; d: string; tags: string; stroke?: boolean; evenodd?: boolean };

const f = (v: number) => Math.round(v * 100) / 100;
const pt = (r: number, a: number) => `${f(50 + r * Math.cos(a))} ${f(50 + r * Math.sin(a))}`;

function polygon(sides: number, rot = -Math.PI / 2) {
  const p = Array.from({ length: sides }, (_, i) => pt(50, rot + (i * 2 * Math.PI) / sides));
  return `M${p.join("L")}Z`;
}

function star(points: number, inner: number) {
  const p = Array.from({ length: points * 2 }, (_, i) =>
    pt(i % 2 ? inner : 50, -Math.PI / 2 + (i * Math.PI) / points),
  );
  return `M${p.join("L")}Z`;
}

// a circle with rounded bumps, the classic badge edge
function scallop(bumps: number, depth: number) {
  const p: string[] = [];
  for (let i = 0; i <= bumps * 8; i++) {
    const a = (i / (bumps * 8)) * 2 * Math.PI;
    p.push(pt(50 - depth + depth * Math.cos(a * bumps), a));
  }
  return `M${p.join("L")}Z`;
}

function petals(count: number) {
  const p: string[] = [];
  for (let i = 0; i <= 360; i++) {
    const a = (i / 360) * 2 * Math.PI;
    p.push(pt(50 * Math.abs(Math.cos((a * count) / 2)) ** 0.6, a));
  }
  return `M${p.join("L")}Z`;
}

function wave(cycles: number) {
  let d = "M0 50";
  const step = 100 / (cycles * 2);
  for (let i = 0; i < cycles * 2; i++) d += `q${f(step / 2)} ${i % 2 ? 30 : -30} ${f(step)} 0`;
  return d;
}

export const SHAPES: Shape[] = [
  { name: "triangle", d: "M50 4L96 92H4Z", tags: "polygon geometry" },
  { name: "diamond", d: "M50 0L100 50L50 100L0 50Z", tags: "rhombus geometry" },
  { name: "pentagon", d: polygon(5), tags: "polygon geometry" },
  { name: "hexagon", d: polygon(6, 0), tags: "polygon honeycomb geometry" },
  { name: "octagon", d: polygon(8, Math.PI / 8), tags: "polygon stop geometry" },
  { name: "star", d: star(5, 20), tags: "rating favourite" },
  { name: "star six", d: star(6, 28), tags: "rating" },
  { name: "burst", d: star(12, 38), tags: "badge sale sticker starburst" },
  { name: "burst sharp", d: star(20, 40), tags: "badge sale sticker starburst seal" },
  { name: "sparkle", d: star(4, 12), tags: "twinkle shine" },
  { name: "asterisk", d: star(8, 10), tags: "star" },
  { name: "scallop badge", d: scallop(14, 4), tags: "badge seal sticker stamp" },
  { name: "flower", d: petals(6), tags: "petal floral" },
  { name: "clover", d: petals(4), tags: "petal floral luck" },
  {
    name: "heart",
    d: "M50 90C20 68 2 50 2 30C2 14 14 4 28 4c10 0 18 6 22 14C54 10 62 4 72 4c14 0 26 10 26 26c0 20-18 38-48 60Z",
    tags: "love like",
  },
  { name: "arch", d: "M0 100V50A50 50 0 0 1 100 50V100Z", tags: "door window" },
  { name: "half circle", d: "M0 75A50 50 0 0 1 100 75Z", tags: "semicircle sunrise" },
  { name: "quarter circle", d: "M0 0A100 100 0 0 1 100 100H0Z", tags: "corner" },
  {
    name: "ring",
    d: "M0 50a50 50 0 1 0 100 0a50 50 0 1 0-100 0ZM25 50a25 25 0 1 1 50 0a25 25 0 1 1-50 0Z",
    tags: "donut circle",
    evenodd: true,
  },
  { name: "pill", d: "M25 25h50a25 25 0 0 1 0 50h-50a25 25 0 0 1 0-50Z", tags: "capsule button" },
  { name: "cross", d: "M35 0h30v35h35v30h-35v35h-30v-35h-35v-30h35Z", tags: "plus add" },
  { name: "arrow", d: "M0 38h60V14l40 36-40 36V62H0Z", tags: "right direction next" },
  { name: "chevron", d: "M10 0h40l40 50-40 50H10l40-50Z", tags: "arrow next" },
  {
    name: "speech bubble",
    d: "M10 6h80a8 8 0 0 1 8 8v52a8 8 0 0 1-8 8H42L20 94V74H10a8 8 0 0 1-8-8V14a8 8 0 0 1 8-8Z",
    tags: "chat message quote comment",
  },
  {
    name: "cloud",
    d: "M24 82a22 22 0 0 1-2-44a28 28 0 0 1 54-6a24 24 0 0 1 4 50Z",
    tags: "weather sky",
  },
  {
    name: "blob",
    d: "M52 4c20 0 38 12 42 32s-6 42-26 54S20 96 10 76S0 34 14 18S36 4 52 4Z",
    tags: "organic fluid",
  },
  {
    name: "blob soft",
    d: "M60 6c16 4 34 20 34 40s-12 44-38 48S6 82 6 60S22 20 34 10S48 3 60 6Z",
    tags: "organic fluid",
  },
  { name: "leaf", d: "M6 94C6 40 40 6 94 6C94 60 60 94 6 94Z", tags: "nature plant" },
  { name: "tag", d: "M4 30L30 4h60a6 6 0 0 1 6 6v80a6 6 0 0 1-6 6H30L4 70Z", tags: "label price" },
  { name: "ribbon", d: "M0 20h100l-14 30 14 30H0l14-30Z", tags: "banner label" },
  {
    name: "frame corners",
    d: "M4 30V4h26M70 4h26v26M96 70v26H70M30 96H4V70",
    tags: "viewfinder crop",
    stroke: true,
  },
  { name: "squiggle", d: wave(3), tags: "wave line decoration", stroke: true },
  { name: "wave long", d: wave(6), tags: "line decoration zigzag", stroke: true },
  {
    name: "underline swoosh",
    d: "M4 70C30 50 70 46 96 60",
    tags: "highlight stroke",
    stroke: true,
  },
  {
    name: "circle scribble",
    d: "M60 10C30 6 6 24 8 50s28 42 52 40s38-22 34-46S62 4 40 12",
    tags: "highlight hand drawn",
    stroke: true,
  },
];
