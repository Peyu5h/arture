import { form, words } from "./kit";
import type { Title } from "./titles";

const INK = "#111113";
const PAPER = "#f5f3ee";
const WHITE = "#ffffff";
// drawn by hand, once and a bit round
const RING =
  "M62 9C34 3 9 20 8 49C7 77 29 94 55 92C79 90 95 72 93 47C91 22 70 6 43 11C33 13 25 18 19 25";
const STAR = (() => {
  const point = (i: number) => {
    const r = i % 2 ? 41 : 49;
    const a = (i * Math.PI) / 16;
    return `${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`;
  };
  return `M${Array.from({ length: 32 }, (_, i) => point(i)).join("L")}Z`;
})();

export const CALLOUTS: Title[] = [
  {
    id: "stat",
    name: "Number counts up",
    group: "Callouts",
    about: "A big number that runs up to its value, and what it means. Results and reports.",
    seconds: 4,
    parts: ({ u }) => [
      words("12,480", 24 * u, {
        y: 4 * u,
        anchor: "bottom",
        font: "Geist",
        weight: 680,
        spacing: -0.05,
        lineHeight: 1,
        in: ["count", 1.4],
        out: ["fade", 0.4],
      }),
      words("trees planted this year", 4.6 * u, {
        y: 6 * u,
        anchor: "top",
        weight: 480,
        color: "#d9d9dc",
        from: 0.3,
        in: ["rise", 0.6],
        out: ["fade", 0.4],
      }),
    ],
  },
  {
    id: "pointer",
    name: "Pointer",
    group: "Callouts",
    about: "A dot on something, a line from it and its name. Shows a part of a product.",
    seconds: 4,
    parts: ({ u }) => {
      const [dot, long] = [{ x: -16 * u, y: 12 * u }, 22 * u];
      const turn = -45;
      const half = long / 2 / Math.SQRT2;
      const end = { x: dot.x + half * 2, y: dot.y - half * 2 };
      return [
        form(long, 0.32 * u, {
          x: dot.x + half,
          y: dot.y - half,
          rotation: turn,
          color: WHITE,
          from: 0.25,
          in: ["wipe", 0.35],
          out: ["fade", 0.3],
        }),
        form(5.4 * u, 5.4 * u, {
          ...dot,
          shape: "ellipse",
          color: "#ffffff40",
          in: ["pop", 0.35],
          out: ["fade", 0.3],
          loop: ["pulse", 0.9],
        }),
        form(2 * u, 2 * u, {
          ...dot,
          shape: "ellipse",
          color: WHITE,
          in: ["pop", 0.35],
          out: ["fade", 0.3],
        }),
        words("Solid brass", 4.2 * u, {
          x: end.x,
          y: end.y,
          align: "left",
          anchor: "left",
          weight: 600,
          color: INK,
          background: WHITE,
          radius: 0.2,
          pad: 0.55,
          from: 0.5,
          in: ["wipe", 0.4],
          out: ["fade", 0.3],
        }),
      ];
    },
  },
  {
    id: "ring",
    name: "Circled",
    group: "Callouts",
    about: "A hand drawn ring round something with a handwritten note. Look here.",
    seconds: 3.5,
    parts: ({ u }) => [
      form(46 * u, 30 * u, {
        y: 5 * u,
        shape: "path",
        name: "Ring",
        d: RING,
        stroke: { color: "#ff4b3e", width: 1 * u },
        in: ["wipe", 0.5],
        out: ["fade", 0.25],
      }),
      words("this one!", 10 * u, {
        x: 14 * u,
        y: -12 * u,
        anchor: "bottom",
        rotation: -5,
        font: "Caveat",
        weight: 700,
        color: "#ff4b3e",
        lineHeight: 1,
        from: 0.4,
        in: ["wipe", 0.45],
        out: ["fade", 0.25],
      }),
    ],
  },
  {
    id: "price",
    name: "Price badge",
    group: "Callouts",
    about: "A turning badge with a price or a short offer on it. Shops and menus.",
    seconds: 4,
    parts: ({ u }) => [
      form(40 * u, 40 * u, {
        shape: "path",
        name: "Badge",
        d: STAR,
        color: "#ff5a36",
        in: ["pop", 0.45],
        out: ["pop", 0.3],
        loop: ["spin", 16],
      }),
      words("only\n$12", 10.6 * u, {
        rotation: -8,
        font: "Bricolage Grotesque",
        weight: 780,
        spacing: -0.04,
        lineHeight: 0.92,
        color: PAPER,
        w: 40 * u,
        from: 0.12,
        in: ["pop", 0.45],
        out: ["pop", 0.3],
      }),
    ],
  },
];

export const ENDS: Title[] = [
  {
    id: "thanks",
    name: "Thanks",
    group: "End screens",
    about: "A dark last card with a thank you and where to find you.",
    seconds: 4.5,
    whole: true,
    parts: ({ u, w, h }) => [
      form(w, h, { color: "#141416", in: ["fade", 0.5] }),
      words("Thanks for watching", 13 * u, {
        y: 3 * u,
        anchor: "bottom",
        font: "Instrument Serif",
        weight: 400,
        spacing: -0.02,
        lineHeight: 1,
        color: PAPER,
        from: 0.3,
        in: ["mask", 0.9, "word"],
      }),
      words("yourname.com", 3.8 * u, {
        y: 8 * u,
        anchor: "top",
        weight: 500,
        color: "#a5a4a0",
        from: 0.9,
        in: ["fade", 0.6],
      }),
    ],
  },
  {
    id: "next",
    name: "Watch next",
    group: "End screens",
    about: "An empty frame for the next video beside a line of words. Channels with links.",
    seconds: 6,
    whole: true,
    parts: ({ u, w, h, wide, left, right, tall }) => {
      const long = (wide ? 70 : 80) * u;
      const x = wide ? right - long / 2 : 0;
      const y = wide ? 0 : tall ? 20 * u : 14 * u;
      return [
        form(w, h, { color: "#e9e4da", in: ["wipe", 0.6, "down"] }),
        form(long, (long * 9) / 16, {
          x,
          y,
          radius: 1.4 * u,
          color: "#d9d2c4",
          stroke: { color: INK, width: 0.35 * u },
          from: 0.4,
          in: ["rise", 0.6],
        }),
        words("Watch\nthis next", 11.5 * u, {
          x: wide ? left : 0,
          y: wide ? 0 : y - (long * 9) / 32 - 7 * u,
          ...(wide
            ? { align: "left" as const, anchor: "left" as const }
            : { anchor: "bottom" as const }),
          weight: 660,
          spacing: -0.04,
          lineHeight: 0.98,
          color: INK,
          w: 60 * u,
          from: 0.5,
          in: ["mask", 0.8, "line"],
        }),
      ];
    },
  },
  {
    id: "sign-off",
    name: "Sign off",
    group: "End screens",
    about: "A name and what happens next on a bright last card. Brands and events.",
    seconds: 4,
    whole: true,
    parts: ({ u, w, h, low }) => [
      form(w, h, { color: "#ff5a36", in: ["wipe", 0.5] }),
      words("Field & Fern", 16 * u, {
        font: "Fraunces",
        weight: 600,
        spacing: -0.045,
        lineHeight: 0.96,
        color: "#1a0f0a",
        from: 0.35,
        in: ["mask", 0.8],
      }),
      words("Open every day from nine", 3.8 * u, {
        y: low,
        weight: 540,
        color: "#1a0f0a",
        from: 0.8,
        in: ["fade", 0.6],
      }),
    ],
  },
];
