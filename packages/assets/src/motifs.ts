import { circle, clip, f, grid, petals, rrect, scallop, star, wave, zigzag } from "./geo";
import type { Shape } from "./shapes";

const OGEE = "M6 98V48C6 32 24 24 36 16C43 11 48 6 50 2C52 6 57 11 64 16C76 24 94 32 94 48V98Z";

const toran = () => {
  let d = "M0 0H100V8H0Z";
  for (let i = 0; i < 7; i++) {
    const x = f(7 + i * 14.33);
    d += `M${x} 8C${f(+x + 6)} 22 ${f(+x + 6)} 36 ${x} 48C${f(+x - 6)} 36 ${f(+x - 6)} 22 ${x} 8Z`;
    if (i < 6) d += circle(+x + 7.2, 13, 4);
  }
  return d;
};

const bunting = () => {
  let d = "M0 6Q50 22 100 6V10Q50 26 0 10Z";
  for (let i = 0; i < 6; i++) {
    const x = 4 + i * 16;
    const y = f(8 + 16 * (1 - ((x + 6 - 50) / 50) ** 2) * 0.9);
    d += `M${x} ${y}H${x + 12}L${x + 6} ${f(+y + 22)}Z`;
  }
  return d;
};

const diagonal = () => {
  let d = "";
  for (let c = -100; c < 200; c += 20)
    d += clip([
      [c, 0],
      [c + 10, 0],
      [c + 110, 100],
      [c + 100, 100],
    ]);
  return d;
};

export const MOTIFS: Shape[] = [
  {
    name: "diya",
    cat: "ornament",
    d: "M8 62C8 82 28 92 50 92S92 82 92 62ZM50 8C58 22 64 32 64 42A14 14 0 0 1 36 42C36 32 42 22 50 8Z",
    tags: "lamp deepak diwali festival light puja",
    use: "Diwali and puja posters, beside a greeting",
  },
  {
    name: "kalash",
    cat: "ornament",
    d: `M30 42H70V46C84 54 90 66 86 80C82 92 68 98 50 98S18 92 14 80C10 66 16 54 30 46ZM26 36H74V42H26Z${circle(50, 24, 12)}M38 36C26 34 16 26 12 16C24 16 34 22 40 34ZM62 36C74 34 84 26 88 16C76 16 66 22 60 34Z`,
    tags: "pot puja wedding griha pravesh shubh auspicious",
    use: "wedding cards, housewarming and puja invitations",
  },
  {
    name: "mandala",
    cat: "ornament",
    d: `${scallop(16, 5)}${circle(50, 50, 38)}${petals(8, 34)}${circle(50, 50, 8)}`,
    tags: "rangoli pattern ornament circle traditional",
    use: "large faint ornament behind a title or in a corner",
    evenodd: true,
  },
  {
    name: "rangoli",
    cat: "ornament",
    d: `${petals(8)}${circle(50, 50, 18)}${circle(50, 50, 10)}${grid(8, 1, (i) => circle(50 + 42 * Math.cos(((i + 0.5) * Math.PI) / 4), 50 + 42 * Math.sin(((i + 0.5) * Math.PI) / 4), 4))}`,
    tags: "diwali pongal festival floor art flower",
    use: "festival greetings, corner or centre ornament",
    evenodd: true,
  },
  {
    name: "paisley",
    cat: "ornament",
    d: `M40 96C18 96 6 80 6 62C6 36 30 14 62 10C80 8 94 16 94 30C94 40 86 46 78 44C84 36 78 28 70 30C60 32 58 44 66 52C74 60 74 76 66 86C60 93 50 96 40 96Z${circle(38, 70, 12)}`,
    tags: "mango keri textile pattern ethnic",
    use: "textile, saree and wedding designs",
    evenodd: true,
  },
  {
    name: "toran",
    cat: "ornament",
    d: toran(),
    tags: "door hanging mango leaves marigold festival welcome",
    use: "festive top border across a poster",
  },
  {
    name: "marigold string",
    cat: "ornament",
    d: grid(1, 8, (_, r) => circle(50, 7 + r * 12.3, 7)),
    tags: "genda phool garland flower wedding festival",
    use: "hanging garlands at the sides of a festive poster",
  },
  {
    name: "temple arch",
    cat: "ornament",
    d: OGEE,
    tags: "ogee mughal jharokha mandir palace",
    use: "arch behind a deity image, name or photo",
  },
  {
    name: "kite",
    cat: "ornament",
    d: "M50 2L84 40L50 90L16 40ZM50 90L42 100H58Z",
    tags: "patang sankranti uttarayan lohri sky",
    use: "Makar Sankranti and Uttarayan posters",
  },

  {
    name: "frame corners",
    cat: "frame",
    d: "M4 30V4h26M70 4h26v26M96 70v26H70M30 96H4V70",
    tags: "viewfinder crop focus",
    use: "focus on a photo or product",
    stroke: true,
  },
  {
    name: "frame rounded",
    cat: "frame",
    d: rrect(4, 4, 92, 92, 12),
    tags: "border outline box",
    use: "border around a card or photo",
    stroke: true,
  },
  {
    name: "frame double",
    cat: "frame",
    d: "M2 2H98V98H2ZM10 10H90V90H10Z",
    tags: "border certificate invitation classic",
    use: "certificates and formal invitations",
    stroke: true,
  },
  {
    name: "frame arch",
    cat: "frame",
    d: OGEE,
    tags: "jharokha ogee mughal wedding window",
    use: "wedding invitation or photo frame",
    stroke: true,
  },
  {
    name: "frame circle",
    cat: "frame",
    d: `${circle(50, 50, 47)}${circle(50, 50, 40)}`,
    tags: "round border badge portrait",
    use: "around a portrait or logo",
    stroke: true,
  },
  {
    name: "frame brackets",
    cat: "frame",
    d: "M30 4H8V96H30M70 4H92V96H70",
    tags: "brackets quote editorial",
    use: "around a quote or key number",
    stroke: true,
  },

  {
    name: "divider diamond",
    cat: "divider",
    d: "M0 50H40M60 50H100M50 40L60 50L50 60L40 50Z",
    tags: "separator rule line ornament",
    use: "between a title and the body",
    stroke: true,
  },
  {
    name: "divider flourish",
    cat: "divider",
    d: "M0 50H34C40 50 42 40 50 40S60 50 66 50H100M50 40C46 46 46 54 50 60C54 54 54 46 50 40",
    tags: "separator ornament wedding classic",
    use: "invitations and classic menus",
    stroke: true,
  },
  {
    name: "divider dots",
    cat: "divider",
    d: `${circle(20, 50, 6)}${circle(50, 50, 6)}${circle(80, 50, 6)}`,
    tags: "separator ellipsis bullets",
    use: "quiet break between sections",
  },
  {
    name: "divider dashed",
    cat: "divider",
    d: "M0 50H14M22 50H36M44 50H58M66 50H80M88 50H100",
    tags: "separator cut coupon line",
    use: "coupon cut line, section break",
    stroke: true,
  },

  {
    name: "squiggle",
    cat: "decoration",
    d: wave(3),
    tags: "wave line playful",
    use: "playful underline or filler",
    stroke: true,
  },
  {
    name: "wave long",
    cat: "decoration",
    d: wave(6),
    tags: "line zigzag water",
    use: "border line, water",
    stroke: true,
  },
  {
    name: "zigzag line",
    cat: "decoration",
    d: zigzag(8),
    tags: "chevron line retro memphis",
    use: "retro or memphis accent",
    stroke: true,
  },
  {
    name: "underline swoosh",
    cat: "decoration",
    d: "M4 70C30 50 70 46 96 60",
    tags: "highlight stroke emphasis",
    use: "under one key word",
    stroke: true,
  },
  {
    name: "circle scribble",
    cat: "decoration",
    d: "M60 10C30 6 6 24 8 50s28 42 52 40s38-22 34-46S62 4 40 12",
    tags: "highlight hand drawn emphasis",
    use: "circle a price or a word",
    stroke: true,
  },
  {
    name: "brush stroke",
    cat: "decoration",
    d: "M4 40C20 30 60 28 96 34C98 44 96 56 92 64C60 70 30 72 6 66C2 58 2 48 4 40Z",
    tags: "paint highlight marker label",
    use: "painted band behind a word or price",
  },
  {
    name: "bunting",
    cat: "decoration",
    d: bunting(),
    tags: "flags party celebration birthday fair",
    use: "top border for parties, fairs and openings",
  },
  {
    name: "confetti",
    cat: "decoration",
    d: `${circle(14, 20, 4)}${circle(70, 12, 3)}${circle(88, 64, 4)}${circle(30, 82, 3)}M40 30l8-4 3 6-8 4ZM74 36l6 6-4 4-6-6ZM10 56l8 2-2 8-8-2ZM56 70l8-2 2 8-8 2Z${star(4, 3, 7, 52, 50)}${star(4, 3, 6, 90, 90)}`,
    tags: "party celebration birthday anniversary",
    use: "celebration accents scattered around a title",
  },
  {
    name: "scallop edge",
    cat: "decoration",
    d: "M0 0H100V30A10 10 0 0 1 80 30A10 10 0 0 1 60 30A10 10 0 0 1 40 30A10 10 0 0 1 20 30A10 10 0 0 1 0 30Z",
    tags: "awning cafe bakery shop canopy",
    use: "shop awning at the top of a menu or bakery post",
  },
  {
    name: "wave band",
    cat: "decoration",
    d: "M0 0H100V70Q87.5 90 75 70T50 70T25 70T0 70Z",
    tags: "header band water organic",
    use: "header band with a soft lower edge",
  },

  {
    name: "dot grid",
    cat: "pattern",
    d: grid(5, 5, (c, r) => circle(10 + c * 20, 10 + r * 20, 4)),
    tags: "dots texture background",
    use: "quiet texture in an empty corner",
  },
  {
    name: "halftone",
    cat: "pattern",
    d: grid(8, 8, (c, r) => circle(6.25 + c * 12.5, 6.25 + r * 12.5, 0.6 + c * 0.7)),
    tags: "dots retro print comic gradient",
    use: "retro print texture fading across",
  },
  {
    name: "stripes",
    cat: "pattern",
    d: grid(1, 5, (_, r) => `M0 ${r * 20}H100V${r * 20 + 10}H0Z`),
    tags: "lines bands texture",
    use: "bold texture block, sale posters",
  },
  {
    name: "stripes diagonal",
    cat: "pattern",
    d: diagonal(),
    tags: "lines hazard texture sale",
    use: "loud sale or construction texture",
  },
  {
    name: "checker",
    cat: "pattern",
    d: grid(5, 5, (c, r) => ((c + r) % 2 ? "" : `M${c * 20} ${r * 20}h20v20h-20Z`)),
    tags: "chess grid racing retro",
    use: "retro or racing texture",
  },
];
