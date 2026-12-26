import { form, type Kit, type Part, words } from "./kit";

export const TITLE_GROUPS = [
  "Titles",
  "Lower thirds",
  "Openers",
  "Quotes",
  "Lists",
  "Social",
  "Callouts",
  "End screens",
] as const;
export type TitleGroup = (typeof TITLE_GROUPS)[number];
export interface Title {
  id: string;
  name: string;
  group: TitleGroup;
  // what it is good for, in plain words
  about: string;
  seconds: number;
  // covers the frame, so it is not moved to where it is dropped
  whole?: boolean;
  parts: (k: Kit) => Part[];
}

const INK = "#111113";
const PAPER = "#f5f3ee";
const WHITE = "#ffffff";

export const TITLES: Title[] = [
  {
    id: "clean",
    name: "Clean",
    group: "Titles",
    about: "A plain strong title that comes up line by line. Fits anything.",
    seconds: 3.5,
    parts: ({ u }) => [
      words("Your title here", 13 * u, {
        weight: 640,
        spacing: -0.035,
        lineHeight: 1.02,
        in: ["mask", 0.8, "line"],
        out: ["fade", 0.35],
      }),
    ],
  },
  {
    id: "ruled",
    name: "Thin line",
    group: "Titles",
    about: "A title over a thin line with a smaller line of words below. For chapters and talks.",
    seconds: 4,
    parts: ({ u, room }) => [
      form(Math.min(room, 80 * u), 0.35 * u, {
        color: WHITE,
        in: ["wipe", 0.7],
        out: ["wipe", 0.4, "right"],
      }),
      words("Behind the scenes", 9.4 * u, {
        y: -2.6 * u,
        anchor: "bottom",
        spacing: -0.03,
        lineHeight: 1.02,
        from: 0.25,
        in: ["mask", 0.6],
        out: ["mask", 0.4],
      }),
      words("A day at the studio", 3.9 * u, {
        y: 2.8 * u,
        weight: 450,
        anchor: "top",
        color: "#d9d9dc",
        from: 0.4,
        in: ["mask", 0.6, "up"],
        out: ["mask", 0.4, "up"],
      }),
    ],
  },
  {
    id: "impact",
    name: "Tall letters",
    group: "Titles",
    about: "One or two words in tall capitals, letter by letter. Loud: sport, sales, trailers.",
    seconds: 3,
    parts: ({ u, wide }) => [
      words("Full speed", (wide ? 29 : 27) * u, {
        font: "Anton",
        weight: 400,
        caps: true,
        lineHeight: 0.98,
        in: ["mask", 0.8, "letter"],
        out: ["mask", 0.5, "letter", "up"],
      }),
    ],
  },
  {
    id: "quiet",
    name: "Quiet serif",
    group: "Titles",
    about: "A soft serif title that comes into focus word by word. Weddings, travel, slow films.",
    seconds: 4.5,
    parts: ({ u }) => [
      words("The long way home", 14 * u, {
        font: "Instrument Serif",
        weight: 400,
        spacing: -0.015,
        lineHeight: 1,
        in: ["blur", 1.4, "word"],
        out: ["blur", 0.7],
      }),
    ],
  },
  {
    id: "wide",
    name: "Wide capitals",
    group: "Titles",
    about: "Small capitals set far apart that settle into place. Calm, like the start of a film.",
    seconds: 4.5,
    parts: ({ u }) => [
      words("North of here", 5.4 * u, {
        weight: 520,
        caps: true,
        spacing: 0.42,
        lineHeight: 1.5,
        in: ["track", 1.6],
        out: ["fade", 0.6],
      }),
    ],
  },
  {
    id: "marked",
    name: "Marked words",
    group: "Titles",
    about: "A sentence with the words that matter marked in colour. Tips, facts, news.",
    seconds: 4,
    parts: ({ u, room }) => [
      words("It takes only ten minutes a day", 9.6 * u, {
        font: "Bricolage Grotesque",
        weight: 700,
        spacing: -0.025,
        lineHeight: 1.16,
        w: Math.min(room, 86 * u),
        mark: { type: "highlight", color: "#ffe14d", ink: INK, on: "ten minutes" },
        in: ["rise", 0.9, "word"],
        out: ["fade", 0.35],
      }),
    ],
  },
  {
    id: "two-tone",
    name: "Two tones",
    group: "Titles",
    about: "A title with one part in another colour. For a name or a promise.",
    seconds: 3.5,
    parts: ({ u, room }) => [
      words("Small shop, big heart", 12.5 * u, {
        font: "Fraunces",
        weight: 560,
        spacing: -0.03,
        lineHeight: 1.02,
        w: Math.min(room, 80 * u),
        color: PAPER,
        mark: { type: "ink", color: "#ff7a45", on: "big heart" },
        in: ["rise", 0.8, "line"],
        out: ["rise", 0.4],
      }),
    ],
  },
  {
    id: "echo",
    name: "Echo",
    group: "Titles",
    about: "One word three times, outlined above and below. Music, fashion, parties.",
    seconds: 3,
    parts: ({ u }) => {
      const size = 17 * u;
      const line = { font: "Archivo Black", weight: 400, caps: true, spacing: -0.02 } as const;
      const edge = { color: "#ffffff00", outline: { color: WHITE, width: 0.011 } } as const;
      const out = ["fade", 0.3] as const;
      return [
        words("Tonight", size, { ...line, y: -size, from: 0.3, in: ["mask", 0.5], out }),
        words("Tonight", size, { ...line, y: size, from: 0.3, in: ["mask", 0.5, "up"], out }),
        words("Tonight", size, { ...line, in: ["wipe", 0.5], out }),
      ].map((p, i) => (i < 2 ? { ...p, ...edge } : p));
    },
  },
  {
    id: "label",
    name: "Boxed",
    group: "Titles",
    about: "A title in a solid box, easy to read over a busy picture.",
    seconds: 3.5,
    parts: ({ u }) => [
      words("What we learned", 8.4 * u, {
        weight: 640,
        spacing: -0.025,
        color: INK,
        background: WHITE,
        radius: 0.1,
        pad: 0.42,
        in: ["wipe", 0.55],
        out: ["wipe", 0.4, "right"],
      }),
    ],
  },
];
