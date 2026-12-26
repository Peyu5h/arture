import { form, words } from "./kit";
import type { Title } from "./titles";

const INK = "#111113";
const PAPER = "#f5f3ee";
const WHITE = "#ffffff";

export const OPENERS: Title[] = [
  {
    id: "curtain",
    name: "Colour curtain",
    group: "Openers",
    about: "A sheet of colour comes up, shows the title and lifts off the first shot.",
    seconds: 3.2,
    whole: true,
    parts: ({ u, w, h }) => [
      form(w, h, { color: "#1f3dff", in: ["wipe", 0.5, "down"], out: ["wipe", 0.6, "up"] }),
      words("A new season", 15 * u, {
        font: "Bricolage Grotesque",
        weight: 720,
        spacing: -0.04,
        lineHeight: 0.98,
        color: PAPER,
        from: 0.4,
        until: 0.35,
        in: ["mask", 0.7, "word"],
        out: ["mask", 0.4, "word", "up"],
      }),
    ],
  },
  {
    id: "chapter",
    name: "Chapter",
    group: "Openers",
    about: "A big number with the name of the part beside it. Splits a long video into parts.",
    seconds: 3.5,
    parts: ({ u, left, wide }) => {
      const x = wide ? left + 30 * u : left;
      const y = wide ? 0 : 13 * u;
      return [
        words("01", 34 * u, {
          x: left,
          y: wide ? 0 : -10 * u,
          align: "left",
          anchor: "left",
          font: "Anton",
          weight: 400,
          lineHeight: 1,
          color: "#ffffff00",
          outline: { color: WHITE, width: 0.006 },
          in: ["mask", 0.7],
          out: ["fade", 0.4],
        }),
        words("Getting ready", 9 * u, {
          x: wide ? x + 5 * u : x,
          y,
          align: "left",
          anchor: "left",
          weight: 620,
          spacing: -0.03,
          lineHeight: 1.02,
          w: 78 * u,
          from: 0.25,
          in: ["mask", 0.7, "left"],
          out: ["fade", 0.4],
        }),
      ];
    },
  },
  {
    id: "countdown",
    name: "Three, two, one",
    group: "Openers",
    about: "Counts down from three, a second each. Launches, workouts, games.",
    seconds: 3,
    whole: true,
    parts: ({ u, w, h }) => {
      const beat = (n: number) =>
        words(String(3 - n), 62 * u, {
          font: "Archivo Black",
          weight: 400,
          lineHeight: 1,
          color: INK,
          from: n,
          until: 2 - n,
          in: ["pop", 0.3],
          out: ["fade", 0.15],
        });
      return [
        form(w, h, { color: "#ffd233" }),
        form(78 * u, 78 * u, {
          shape: "ellipse",
          stroke: { color: INK, width: 0.8 * u },
          loop: ["pulse", 1],
        }),
        beat(0),
        beat(1),
        beat(2),
      ];
    },
  },
  {
    id: "cinema",
    name: "Cinema bars",
    group: "Openers",
    about: "Black bars close in and the title settles between them, like the start of a film.",
    seconds: 5,
    whole: true,
    parts: ({ u, w, h, tall }) => {
      const bar = tall ? h * 0.24 : h * 0.13;
      const side = (y: number, from: "up" | "down") =>
        form(w, bar, { y, color: "#000000", in: ["mask", 0.9, from], out: ["mask", 0.7, from] });
      return [
        side((bar - h) / 2, "up"),
        side((h - bar) / 2, "down"),
        words("Before the storm", 7 * u, {
          font: "Fraunces",
          weight: 420,
          caps: true,
          spacing: 0.24,
          lineHeight: 1.35,
          from: 0.6,
          in: ["track", 1.8],
          out: ["blur", 0.8],
        }),
      ];
    },
  },
];

export const QUOTES: Title[] = [
  {
    id: "quote-serif",
    name: "Serif quote",
    group: "Quotes",
    about: "A quotation in a large serif, line by line, with who said it.",
    seconds: 5.5,
    parts: ({ u, room }) => [
      words("“Make it simple, then make it kind.”", 10.4 * u, {
        y: 4 * u,
        anchor: "bottom",
        font: "Instrument Serif",
        weight: 400,
        lineHeight: 1.06,
        spacing: -0.01,
        w: Math.min(room, 84 * u),
        in: ["mask", 1.1, "line"],
        out: ["fade", 0.5],
      }),
      words("Mara Lindqvist", 3.2 * u, {
        y: 9 * u,
        anchor: "top",
        weight: 500,
        color: "#d9d9dc",
        from: 0.9,
        in: ["fade", 0.6],
        out: ["fade", 0.5],
      }),
    ],
  },
  {
    id: "quote-card",
    name: "Paper card",
    group: "Quotes",
    about: "A review or a message on a card of paper. Works over any footage.",
    seconds: 5,
    parts: ({ u }) => [
      form(80 * u, 46 * u, {
        color: PAPER,
        radius: 2.4 * u,
        in: ["rise", 0.6],
        out: ["rise", 0.4],
      }),
      words("Best coffee in town. The staff remember your name.", 6 * u, {
        y: -4 * u,
        font: "Fraunces",
        weight: 480,
        spacing: -0.015,
        lineHeight: 1.18,
        color: INK,
        w: 60 * u,
        from: 0.15,
        in: ["rise", 0.8, "line"],
        out: ["rise", 0.4],
      }),
      words("Jonah, regular since May", 2.9 * u, {
        y: 16.4 * u,
        weight: 500,
        color: "#6c6a64",
        from: 0.5,
        in: ["fade", 0.5],
        out: ["fade", 0.25],
      }),
    ],
  },
  {
    id: "quote-line",
    name: "Underlined",
    group: "Quotes",
    about: "A sentence that stands still while a line is drawn under its best part.",
    seconds: 4.5,
    parts: ({ u, room }) => [
      words("Nobody else does it like this", 10 * u, {
        weight: 620,
        spacing: -0.03,
        lineHeight: 1.18,
        w: Math.min(room, 76 * u),
        mark: { type: "underline", color: "#7ee0a3", on: "like this" },
        in: ["draw", 1],
        out: ["fade", 0.4],
      }),
    ],
  },
];
