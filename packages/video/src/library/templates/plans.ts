import { form, words } from "../kit";
import { calm } from "./calm";
import { moments } from "./moments";
import type { PlanOf } from "./plan";
import { sell } from "./sell";
import { work } from "./work";

const INK = "#111113";
const HOT = "#ff5a36";

const loud: Record<string, PlanOf> = {
  // 96 beats a minute: four of them are 2.5 seconds
  "weekend-reel": () => ({
    shots: [
      { photo: "boardwalk", slot: "Setting off", seconds: 2.5, move: "in" },
      {
        photo: "shore",
        slot: "First look",
        seconds: 2.5,
        move: "out",
        cut: ["whip", 0.4, "right"],
      },
      {
        photo: "boards",
        slot: "What you came for",
        seconds: 2.5,
        move: "in",
        cut: ["push", 0.4, "down"],
      },
      {
        photo: "picnic",
        slot: "Something to eat",
        seconds: 2.5,
        move: "out",
        cut: ["whip", 0.4, "left"],
      },
      { photo: "pier", slot: "The end of the day", seconds: 5, move: "in", cut: ["zoom", 0.5] },
    ],
    says: [
      { at: 0.15, seconds: 2.2, title: "hook", words: ["Two days by the sea"] },
      { at: 2.7, seconds: 2.1, title: "place", words: ["Saturday, 7:10"] },
      { at: 5.2, seconds: 2.1, title: "place", words: ["10:30, waves"] },
      { at: 7.7, seconds: 2.1, title: "place", words: ["13:00, lunch"] },
      { at: 10.3, seconds: 2, title: "place", words: ["20:45, last light"] },
      { at: 12.4, seconds: 2.6, title: "follow", words: ["@smallweekends"] },
    ],
    music: ["drive", 0.8],
    effects: [
      ["pop", 0.2, 0.5],
      ["swipe", 2.35, 0.5],
      ["swipe", 4.85, 0.5],
      ["swipe", 7.35, 0.5],
      ["whoosh", 9.7, 0.5],
      ["click", 13.4, 0.8],
    ],
  }),

  // 120 beats a minute: four of them are 2 seconds
  "product-teaser": ({ u, w, h, left, right }) => ({
    background: "#ffffff",
    shots: [
      {
        photo: "headphones",
        slot: "Your product, from the front",
        seconds: 4,
        move: "in",
        place: { x: 0.2, scale: 0.94 },
      },
      {
        photo: "side",
        slot: "Another side of it",
        seconds: 2,
        move: "right",
        place: { x: -0.25, scale: 1 },
        cut: ["push", 0.5, "right"],
      },
      { photo: "case", slot: "A detail", seconds: 2, move: "in", cut: ["push", 0.5, "right"] },
      {
        photo: "books",
        slot: "It in use",
        seconds: 6,
        move: "out",
        place: { x: 0.2, scale: 1.42 },
        cut: ["push", 0.5, "right"],
      },
    ],
    says: [
      {
        at: 0.4,
        seconds: 3.4,
        parts: [
          words("Hush", 23 * u, {
            x: left,
            y: 2 * u,
            align: "left",
            anchor: "bottom-left",
            weight: 660,
            spacing: -0.055,
            lineHeight: 0.95,
            color: INK,
            in: ["mask", 0.8, "letter"],
            out: ["fade", 0.25],
          }),
          words("Headphones that turn\nthe room down", 4.8 * u, {
            x: left + 0.8 * u,
            y: 5 * u,
            align: "left",
            anchor: "top-left",
            weight: 450,
            spacing: -0.015,
            color: "#5d5d63",
            from: 0.6,
            in: ["rise", 0.6, "line"],
            out: ["fade", 0.25],
          }),
        ],
      },
      {
        at: 4.25,
        seconds: 1.6,
        parts: [
          words("40 hours", 11 * u, {
            x: right,
            y: 0,
            align: "right",
            anchor: "bottom-right",
            weight: 660,
            spacing: -0.045,
            color: INK,
            in: ["count", 0.9],
            out: ["fade", 0.2],
          }),
          words("on one charge", 4.6 * u, {
            x: right,
            y: 1.5 * u,
            align: "right",
            anchor: "top-right",
            weight: 450,
            color: "#5d5d63",
            from: 0.15,
            in: ["rise", 0.4],
            out: ["fade", 0.2],
          }),
        ],
      },
      {
        at: 6.25,
        seconds: 1.6,
        parts: [
          words("Folds flat", 9.5 * u, {
            x: right,
            y: -26 * u,
            align: "right",
            anchor: "right",
            weight: 660,
            spacing: -0.045,
            color: INK,
            in: ["mask", 0.5],
            out: ["fade", 0.2],
          }),
        ],
      },
      {
        at: 8.25,
        seconds: 2,
        parts: [
          words("Light as a\npaperback", 9 * u, {
            x: left,
            y: 0,
            align: "left",
            anchor: "left",
            weight: 660,
            spacing: -0.045,
            lineHeight: 1,
            color: INK,
            in: ["mask", 0.6, "line"],
            out: ["fade", 0.2],
          }),
        ],
      },
      {
        at: 10,
        seconds: 4,
        parts: [
          form(w, h, { color: INK, in: ["wipe", 0.6, "down"] }),
          words("Hush", 25 * u, {
            y: 4 * u,
            anchor: "bottom",
            weight: 660,
            spacing: -0.055,
            lineHeight: 0.95,
            shadow: undefined,
            from: 0.5,
            in: ["mask", 0.7, "letter"],
          }),
          words("Out 12 May", 4.6 * u, {
            y: 8 * u,
            anchor: "top",
            weight: 500,
            background: HOT,
            color: "#1a0f0a",
            radius: 2,
            pad: 0.85,
            from: 1,
            in: ["pop", 0.5],
          }),
        ],
      },
    ],
    music: ["forward", 0.8],
    effects: [
      ["whoosh", 3.6, 0.4],
      ["whoosh", 5.6, 0.4],
      ["whoosh", 7.6, 0.4],
      ["hit", 10.1, 0.6],
      ["pop", 11.05, 0.5],
    ],
  }),

  // 128 beats a minute: eight of them are 3.75 seconds
  "event-promo": ({ u, left, low, top }) => ({
    dim: 0.38,
    shots: [
      { photo: "beams", slot: "The room, full", seconds: 3.75, move: "in" },
      { photo: "stage", slot: "Who is on", seconds: 3.75, move: "out", cut: ["fade-white", 0.3] },
      { photo: "crowd", slot: "The best moment", seconds: 7.5, move: "in", cut: ["zoom", 0.5] },
    ],
    says: [
      { at: 0.2, seconds: 3.4, title: "echo", words: ["Tremor"] },
      {
        at: 3.85,
        seconds: 3.4,
        parts: ["Mara Lind", "Tallow", "Night Bus"].map((name, i) =>
          words(name, 18 * u, {
            x: left,
            y: (i - 1) * 19 * u,
            align: "left",
            anchor: "left",
            font: "Anton",
            weight: 400,
            caps: true,
            lineHeight: 1,
            from: i * 0.47,
            in: ["slide", 0.45, "left"],
            out: ["fade", 0.25],
          }),
        ),
      },
      {
        at: 7.6,
        seconds: 3.5,
        parts: [
          words("Saturday", 7 * u, {
            y: -37 * u,
            anchor: "bottom",
            weight: 600,
            in: ["fade", 0.3],
            out: ["fade", 0.25],
          }),
          words("14", 74 * u, {
            font: "Anton",
            weight: 400,
            lineHeight: 1,
            color: HOT,
            in: ["pop", 0.45],
            out: ["fade", 0.25],
          }),
          words("June", 7 * u, {
            y: 37 * u,
            anchor: "top",
            weight: 600,
            from: 0.3,
            in: ["fade", 0.3],
            out: ["fade", 0.25],
          }),
        ],
      },
      {
        at: 11.25,
        seconds: 3.75,
        parts: [
          words("Tremor", 7 * u, {
            x: left,
            y: top,
            align: "left",
            anchor: "left",
            weight: 640,
            spacing: -0.03,
            in: ["fade", 0.4],
          }),
          words("Harbour\nHall", 25 * u, {
            x: left,
            y: low - 34 * u,
            align: "left",
            anchor: "bottom-left",
            font: "Anton",
            weight: 400,
            caps: true,
            lineHeight: 1.02,
            in: ["mask", 0.6, "line"],
          }),
          words("Doors at 8 pm", 7 * u, {
            x: left,
            y: low - 26 * u,
            align: "left",
            anchor: "left",
            weight: 560,
            spacing: -0.02,
            from: 0.4,
            in: ["rise", 0.5],
          }),
          words("Tickets at the door", 4.6 * u, {
            x: left,
            y: low - 12 * u,
            align: "left",
            anchor: "left",
            weight: 600,
            background: HOT,
            color: "#1a0f0a",
            radius: 0.3,
            pad: 0.8,
            from: 0.9,
            in: ["pop", 0.4],
          }),
        ],
      },
    ],
    music: ["dark", 0.8],
    effects: [
      ["riser", 1.35, 0.5],
      ["hit", 3.75, 0.7],
      ["hit", 7.5, 0.7],
      ["whoosh", 10.9, 0.5],
    ],
  }),

  // 120 beats a minute: a tip every four seconds
  "three-tips": () => ({
    dim: 0.28,
    shots: [
      { photo: "plants", slot: "What it is about", seconds: 4, move: "in" },
      {
        photo: "window",
        slot: "The first tip",
        seconds: 4,
        move: "out",
        cut: ["push", 0.4, "right"],
      },
      {
        photo: "watering",
        slot: "The second tip",
        seconds: 4,
        move: "in",
        cut: ["push", 0.4, "right"],
      },
      {
        photo: "roots",
        slot: "The third tip",
        seconds: 6,
        move: "out",
        cut: ["push", 0.4, "right"],
      },
    ],
    says: [
      { at: 0.1, seconds: 3.6, title: "hook", words: ["3 ways to keep plants alive"] },
      { at: 4.3, seconds: 3.4, title: "step", words: ["Tip 1", "More light than you think"] },
      { at: 8.3, seconds: 3.4, title: "step", words: ["Tip 2", "Less water, more often"] },
      { at: 12.3, seconds: 3.1, title: "step", words: ["Tip 3", "A bigger pot each spring"] },
      { at: 15.5, seconds: 2.5, title: "follow", words: ["@windowsillfarm"] },
    ],
    music: ["sunny", 0.7],
    effects: [
      ["pop", 0.15, 0.6],
      ["swipe", 3.85, 0.5],
      ["ding", 4.4, 0.35],
      ["swipe", 7.85, 0.5],
      ["ding", 8.4, 0.35],
      ["swipe", 11.85, 0.5],
      ["ding", 12.4, 0.35],
    ],
  }),
};

export const PLANS: Readonly<Record<string, PlanOf>> = {
  ...loud,
  ...calm,
  ...moments,
  ...sell,
  ...work,
};
