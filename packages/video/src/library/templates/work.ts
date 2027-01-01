import { form, words } from "../kit";
import type { PlanOf } from "./plan";

const INK = "#111113";
const PAPER = "#f6f1e6";

// for teams, clubs and lessons
export const work: Record<string, PlanOf> = {
  "join-us": ({ u, w, h, left }) => ({
    dim: 0.3,
    shots: [
      { photo: "lens", slot: "Where you work", seconds: 4, move: "in" },
      {
        photo: "watering",
        slot: "Somebody doing the job",
        seconds: 5,
        move: "left",
        cut: ["whip", 0.4, "right"],
      },
      {
        photo: "plants",
        slot: "The team, or the room",
        seconds: 4,
        move: "out",
        cut: ["whip", 0.4, "right"],
      },
    ],
    says: [
      { at: 0.2, seconds: 3.5, title: "impact", words: ["We need one more"] },
      {
        at: 4.2,
        seconds: 4.6,
        title: "list",
        words: ["What you get", "Four days a week\nA key to the darkroom\nLunch at one table"],
      },
      {
        at: 9.2,
        seconds: 3.8,
        parts: [
          form(w, h, { color: "#17372f", in: ["wipe", 0.5, "up"] }),
          words("Write\nto us", 27 * u, {
            x: left,
            y: 2 * u,
            align: "left",
            anchor: "bottom-left",
            font: "Bricolage Grotesque",
            weight: 780,
            spacing: -0.05,
            lineHeight: 0.9,
            color: PAPER,
            from: 0.3,
            in: ["mask", 0.6, "line"],
          }),
          words("jobs@example.com", 6.6 * u, {
            x: left + 0.6 * u,
            y: 8 * u,
            align: "left",
            anchor: "top-left",
            weight: 540,
            color: "#9cc4b4",
            from: 0.7,
            in: ["rise", 0.5],
          }),
        ],
      },
    ],
    music: ["forward", 0.8],
    effects: [
      ["hit", 0.2, 0.5],
      ["whoosh", 3.7, 0.4],
      ["whoosh", 8.7, 0.4],
    ],
  }),

  "year-in-numbers": ({ u }) => ({
    dim: 0.42,
    shots: [
      { photo: "forest", slot: "A picture for the year", seconds: 3.5, move: "in" },
      {
        photo: "watering",
        slot: "For the first number",
        seconds: 3.5,
        move: "out",
        cut: ["luma", 0.6],
      },
      { photo: "roots", slot: "For the second", seconds: 3.5, move: "in", cut: ["luma", 0.6] },
      {
        photo: "fjord",
        slot: "For what comes next",
        seconds: 4.5,
        move: "out",
        cut: ["luma", 0.6],
      },
    ],
    says: [
      { at: 0.3, seconds: 3, title: "wide", words: ["Our year"] },
      { at: 3.7, seconds: 3.1, title: "stat", words: ["12,480", "trees in the ground"] },
      { at: 7.2, seconds: 3.1, title: "stat", words: ["316", "people with dirty hands"] },
      {
        at: 10.9,
        seconds: 4.1,
        parts: [
          words("Next year, the north slope", 10 * u, {
            font: "Instrument Serif",
            weight: 400,
            spacing: -0.02,
            lineHeight: 1.02,
            in: ["mask", 0.8, "word"],
          }),
        ],
      },
    ],
    music: ["morning", 0.9],
  }),

  "lesson-opener": ({ u, left, w, h }) => ({
    background: "#17372f",
    shots: [
      {
        photo: "lens",
        slot: "What the lesson is about",
        seconds: 10,
        move: "in",
        place: { x: 0.28, scale: 1.3 },
      },
    ],
    says: [
      {
        at: 0.2,
        seconds: 9.8,
        parts: [
          form(w * 0.52, h, {
            x: -w * 0.24,
            color: "#17372f",
            name: "Side",
            in: ["wipe", 0.7, "right"],
          }),
          words("Lesson 3", 5 * u, {
            x: left,
            y: -30 * u,
            align: "left",
            anchor: "left",
            weight: 560,
            color: "#9cc4b4",
            from: 0.5,
            in: ["rise", 0.5],
          }),
          words("Light from\none window", 11.4 * u, {
            x: left,
            y: -9 * u,
            align: "left",
            anchor: "left",
            font: "Fraunces",
            weight: 560,
            spacing: -0.03,
            lineHeight: 1,
            color: PAPER,
            from: 0.7,
            in: ["mask", 0.8, "line"],
          }),
          words("Where to stand\nWhat to turn off\nOne picture to take home", 5 * u, {
            x: left,
            y: 22 * u,
            align: "left",
            anchor: "left",
            weight: 460,
            lineHeight: 1.5,
            color: "#d6e2dc",
            from: 1.8,
            in: ["rise", 0.5, "line"],
          }),
        ],
      },
    ],
    music: ["focus", 0.8],
    effects: [["click", 0.5, 0.4]],
  }),
};
