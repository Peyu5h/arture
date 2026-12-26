import { words } from "../kit";
import type { PlanOf } from "./plan";

const INK = "#111113";

export const calm: Record<string, PlanOf> = {
  quote: () => ({
    dim: 0.2,
    shots: [{ photo: "forest", slot: "A quiet picture", seconds: 8, move: "in", fadeOut: 0.8 }],
    says: [
      {
        at: 0.5,
        seconds: 7,
        title: "quote-serif",
        words: ["Go slowly enough to hear what the place is saying", "Mara Lind"],
      },
    ],
    music: ["focus", 0.9],
  }),

  "before-and-after": ({ left, low, top, u }) => ({
    dim: 0.12,
    shots: [
      { photo: "kitchen-before", slot: "How it was", seconds: 3.75 },
      {
        photo: "kitchen",
        slot: "How it is now, from the same place",
        seconds: 5.25,
        cut: ["wipe", 1.5, "left"],
      },
    ],
    says: [
      { at: 0.3, seconds: 2.9, title: "label", words: ["Before"], to: { x: 0, y: top } },
      { at: 4.6, seconds: 4.4, title: "label", words: ["After"], to: { x: 0, y: top } },
      {
        at: 5.2,
        seconds: 3.8,
        parts: [
          words("Eleven days,\none kitchen", 11 * u, {
            x: left,
            y: low,
            align: "left",
            anchor: "bottom-left",
            weight: 640,
            spacing: -0.04,
            lineHeight: 1.02,
            in: ["mask", 0.8, "line"],
          }),
        ],
      },
    ],
    music: ["coffee", 0.8],
    effects: [
      ["swell", 1.4, 0.4],
      ["success", 4.4, 0.35],
    ],
  }),

  // 60 beats a minute: a photo for every four
  "photo-story": ({ w, h }) => ({
    dim: 0.14,
    shots: [
      { photo: "fjord", slot: "Where it starts", seconds: 4, move: "in" },
      { photo: "boats", slot: "A place", seconds: 4, move: "left", cut: ["crossfade", 1.2] },
      { photo: "cabins", slot: "A wide view", seconds: 4, move: "in", cut: ["crossfade", 1.2] },
      { photo: "mug", slot: "A small thing", seconds: 4, move: "right", cut: ["crossfade", 1.2] },
      { photo: "tent", slot: "An evening", seconds: 4, move: "in", cut: ["crossfade", 1.2] },
      {
        photo: "aurora",
        slot: "The one to end on",
        seconds: 4,
        move: "out",
        cut: ["crossfade", 1.2],
        fadeOut: 1,
      },
    ],
    says: [
      { at: 0.5, seconds: 3, title: "quiet", words: ["Two weeks north"] },
      {
        at: 4.7,
        seconds: 2.8,
        title: "name-serif",
        words: ["The old harbour", "Day two"],
        to: { x: 0, y: -0.17 * h },
      },
      {
        at: 8.7,
        seconds: 2.8,
        title: "name-serif",
        words: ["Red doors, white hill", "Day five"],
        to: { x: 0, y: -0.3 * h },
      },
      {
        at: 12.7,
        seconds: 2.8,
        title: "name-serif",
        words: ["Coffee at minus nine", "Day eight"],
        to: { x: -0.22 * w, y: -0.3 * h },
      },
      {
        at: 16.7,
        seconds: 2.8,
        title: "name-serif",
        words: ["One night outside", "Day eleven"],
        to: { x: 0, y: -0.3 * h },
      },
      {
        at: 20.7,
        seconds: 2.6,
        title: "name-serif",
        words: ["And then this", "The last night"],
        to: { x: 0, y: -0.3 * h },
      },
    ],
    music: ["horizon", 0.9],
  }),

  "end-card": ({ left, u }) => ({
    background: "#e9e4da",
    shots: [
      {
        photo: "lens",
        slot: "You, or a picture from the video",
        seconds: 8,
        place: { x: 0.275, scale: 1 },
        enter: { type: "slide", seconds: 0.8, from: "right" },
      },
    ],
    says: [
      {
        at: 0.3,
        seconds: 7.7,
        parts: [
          words("Thanks for\nwatching", 16 * u, {
            x: left,
            y: 4 * u,
            align: "left",
            anchor: "bottom-left",
            font: "Instrument Serif",
            weight: 400,
            spacing: -0.025,
            lineHeight: 0.98,
            color: INK,
            in: ["mask", 0.9, "line"],
          }),
          words("A new one every Tuesday", 4.2 * u, {
            x: left,
            y: 9 * u,
            align: "left",
            anchor: "left",
            weight: 450,
            color: "#5c574d",
            from: 0.6,
            in: ["rise", 0.6],
          }),
          words("Follow along", 4 * u, {
            x: left,
            y: 21 * u,
            align: "left",
            anchor: "left",
            weight: 600,
            color: "#e9e4da",
            background: INK,
            shadow: undefined,
            radius: 2,
            pad: 0.95,
            from: 1.1,
            in: ["pop", 0.45],
          }),
        ],
      },
    ],
    music: ["morning", 0.9],
    effects: [["click", 1.5, 0.7]],
  }),
};
