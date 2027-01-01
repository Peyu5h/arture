import { form, words } from "../kit";
import type { PlanOf } from "./plan";

const INK = "#111113";
const PAPER = "#f6f1e6";

// for shops and homes
export const sell: Record<string, PlanOf> = {
  "flash-sale": ({ u, w, h, left }) => ({
    background: "#ffffff",
    shots: [
      {
        photo: "side",
        slot: "What is cheaper",
        seconds: 4,
        move: "in",
        place: { x: 0.02, y: 0.2, scale: 1.1 },
      },
      {
        photo: "case",
        slot: "Another look at it",
        seconds: 4,
        move: "out",
        cut: ["push", 0.4, "up"],
      },
    ],
    says: [
      {
        at: 0,
        seconds: 4,
        parts: [
          form(w, h * 0.4, {
            y: -h * 0.3,
            color: "#f2b92f",
            in: ["wipe", 0.4, "down"],
            out: ["mask", 0.3, "up"],
          }),
          words("3 days", 27 * u, {
            x: left,
            y: -h * 0.33,
            align: "left",
            anchor: "left",
            font: "Bricolage Grotesque",
            weight: 800,
            spacing: -0.06,
            lineHeight: 0.9,
            color: INK,
            from: 0.2,
            in: ["mask", 0.5, "letter"],
            out: ["fade", 0.2],
          }),
          words("Everything that folds", 5.2 * u, {
            x: left + 0.8 * u,
            y: -h * 0.165,
            align: "left",
            anchor: "left",
            weight: 540,
            color: INK,
            from: 0.5,
            in: ["rise", 0.4],
            out: ["fade", 0.2],
          }),
        ],
      },
      {
        at: 4,
        seconds: 4,
        parts: [
          form(w, 30 * u, { y: h / 2 - 15 * u, color: INK, in: ["wipe", 0.45, "up"] }),
          words("30% less", 16 * u, {
            x: left,
            y: h / 2 - 17.5 * u,
            align: "left",
            anchor: "left",
            font: "Bricolage Grotesque",
            weight: 800,
            spacing: -0.05,
            lineHeight: 1,
            color: "#f2b92f",
            from: 0.25,
            in: ["mask", 0.5],
          }),
          words("Until Sunday evening", 4.4 * u, {
            x: left + 0.4 * u,
            y: h / 2 - 6.5 * u,
            align: "left",
            anchor: "left",
            weight: 500,
            color: PAPER,
            from: 0.6,
            in: ["fade", 0.4],
          }),
        ],
      },
    ],
    music: ["dark", 0.8],
    effects: [
      ["hit", 0.1, 0.5],
      ["whoosh", 3.7, 0.5],
      ["pop", 4.35, 0.5],
    ],
  }),

  "shop-visit": () => ({
    shots: [
      { photo: "plants", slot: "Your shop at its best", seconds: 3.5, move: "in" },
      {
        photo: "watering",
        slot: "You at work",
        seconds: 3,
        move: "left",
        cut: ["slide", 0.5, "right"],
      },
      {
        photo: "roots",
        slot: "A detail, close",
        seconds: 3,
        move: "in",
        cut: ["slide", 0.5, "right"],
      },
      {
        photo: "window",
        slot: "What people take home",
        seconds: 5.5,
        move: "out",
        cut: ["circle", 0.7],
      },
    ],
    dim: 0.16,
    says: [
      { at: 0.3, seconds: 3, title: "two-tone", words: ["Small shop, green thumbs"] },
      { at: 3.8, seconds: 2.5, title: "topic", words: ["Grown from seed"] },
      { at: 6.8, seconds: 2.5, title: "topic", words: ["Repotted for free"] },
      {
        at: 10,
        seconds: 5,
        title: "sign-off",
        words: ["Glasshouse", "Mill Lane 4, Tuesday to Saturday"],
      },
    ],
    music: ["sunny", 0.8],
    effects: [
      ["swipe", 3.3, 0.4],
      ["swipe", 6.3, 0.4],
      ["sparkle", 9.6, 0.4],
    ],
  }),

  "home-tour": ({ u, left, low }) => ({
    dim: 0.14,
    shots: [
      { photo: "kitchen", slot: "The best room first", seconds: 4, move: "in" },
      { photo: "window", slot: "The light", seconds: 3, move: "left", cut: ["split", 0.5] },
      {
        photo: "plants",
        slot: "A corner to sit in",
        seconds: 3,
        move: "right",
        cut: ["split", 0.5],
      },
      {
        photo: "kitchen",
        slot: "The room people remember",
        seconds: 5,
        move: "out",
        cut: ["crossfade", 0.6],
      },
    ],
    says: [
      {
        at: 0.3,
        seconds: 3.4,
        parts: [
          words("To let", 30 * u, {
            x: left,
            y: low - 8 * u,
            align: "left",
            anchor: "bottom-left",
            font: "Instrument Serif",
            weight: 400,
            spacing: -0.03,
            lineHeight: 1,
            in: ["mask", 0.7],
            out: ["fade", 0.3],
          }),
          words("Three rooms, second floor", 5 * u, {
            x: left + 0.6 * u,
            y: low - 5 * u,
            align: "left",
            anchor: "top-left",
            weight: 500,
            from: 0.4,
            in: ["rise", 0.5],
            out: ["fade", 0.3],
          }),
        ],
      },
      { at: 4.2, seconds: 2.6, title: "place", words: ["Morning sun, 84 m²"] },
      { at: 7.2, seconds: 2.6, title: "place", words: ["Balcony to the yard"] },
      {
        at: 10.3,
        seconds: 4.7,
        parts: [
          words("1,150", 24 * u, {
            x: left,
            y: low - 8 * u,
            align: "left",
            anchor: "bottom-left",
            font: "Instrument Serif",
            weight: 400,
            spacing: -0.03,
            lineHeight: 1,
            in: ["count", 1],
          }),
          words("a month, from 1 September", 5 * u, {
            x: left + 0.6 * u,
            y: low - 5 * u,
            align: "left",
            anchor: "top-left",
            weight: 500,
            from: 0.5,
            in: ["rise", 0.5],
          }),
        ],
      },
    ],
    music: ["coffee", 0.8],
    effects: [
      ["whoosh", 3.7, 0.3],
      ["whoosh", 6.7, 0.3],
    ],
  }),
};
