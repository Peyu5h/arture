import { form, words } from "../kit";
import type { PlanOf } from "./plan";

// for friends, trips and evenings
export const moments: Record<string, PlanOf> = {
  "film-opening": () => ({
    shots: [
      { photo: "fjord", slot: "Where it begins", seconds: 4.5, move: "right" },
      {
        photo: "cabins",
        slot: "Who lives there",
        seconds: 4.5,
        move: "in",
        cut: ["crossfade", 1.2],
      },
      {
        photo: "aurora",
        slot: "The picture for the title",
        seconds: 7,
        move: "in",
        cut: ["fade-black", 1.4],
        fadeOut: 1,
      },
    ],
    says: [
      { at: 1, seconds: 3, title: "quiet", words: ["A film by Ines Roth"] },
      { at: 5.4, seconds: 3, title: "quiet", words: ["Seven houses, one road"] },
      { at: 10, seconds: 5.6, title: "cinema", words: ["The long night"] },
    ],
    music: ["horizon", 0.9],
    effects: [["hit", 10.4, 0.4]],
  }),

  "birthday-wish": ({ u }) => ({
    dim: 0.12,
    shots: [
      { photo: "picnic", slot: "The two of you, or a good day", seconds: 3.5, move: "in" },
      {
        photo: "boats",
        slot: "A place you both know",
        seconds: 3,
        move: "left",
        cut: ["heart", 0.7],
      },
      {
        photo: "crowd",
        slot: "Something that sparkles",
        seconds: 5.5,
        move: "in",
        cut: ["star", 0.7],
      },
    ],
    says: [
      { at: 0.4, seconds: 2.8, title: "label", words: ["One year older"] },
      { at: 3.6, seconds: 2.6, title: "label", words: ["And still cannot row"] },
      {
        at: 6.8,
        seconds: 5.2,
        parts: [
          words("Happy\nbirthday,", 17 * u, {
            y: -2 * u,
            anchor: "bottom",
            font: "Caveat",
            weight: 700,
            lineHeight: 0.82,
            rotation: -4,
            in: ["wipe", 1],
          }),
          words("Ines", 32 * u, {
            y: 0,
            anchor: "top",
            font: "Caveat",
            weight: 700,
            lineHeight: 0.9,
            rotation: -4,
            color: "#ffd34d",
            from: 0.9,
            in: ["pop", 0.5],
          }),
        ],
      },
    ],
    music: ["sunny", 0.8],
    effects: [
      ["sparkle", 6.3, 0.5],
      ["pop", 7.7, 0.5],
    ],
  }),

  "starting-soon": ({ u, w, h, left, low }) => ({
    dim: 0.5,
    shots: [{ photo: "stage", slot: "The room, or you", seconds: 12, move: "in", fadeOut: 0.6 }],
    says: [
      {
        at: 0.2,
        seconds: 8.8,
        parts: [
          words("Starting soon", 17 * u, {
            x: left,
            y: -4 * u,
            align: "left",
            anchor: "left",
            font: "Bricolage Grotesque",
            weight: 780,
            spacing: -0.05,
            lineHeight: 0.95,
            in: ["mask", 0.7, "word"],
            out: ["fade", 0.2],
          }),
          words("Fetch something to drink. We begin at eight.", 5 * u, {
            x: left + 0.6 * u,
            y: 12 * u,
            align: "left",
            anchor: "left",
            weight: 480,
            color: "#e2e0da",
            from: 0.5,
            in: ["rise", 0.5],
            out: ["fade", 0.2],
          }),
          form(w - (w / 2 + left) * 2, 0.8 * u, {
            y: low + 4 * u,
            color: "#ff5a36",
            name: "Time left",
            in: ["wipe", 8.4, "left"],
            out: ["fade", 0.2],
          }),
        ],
      },
      { at: 9, seconds: 3, title: "countdown" },
    ],
    music: ["drive", 0.7],
    effects: [
      ["click", 9, 0.6],
      ["click", 10, 0.6],
      ["click", 11, 0.6],
      ["riser", h > w ? 7 : 6.9, 0.4],
    ],
  }),

  "kind-words": () => ({
    dim: 0.1,
    shots: [
      { photo: "window", slot: "What they bought, or where", seconds: 5, move: "in" },
      {
        photo: "plants",
        slot: "Another picture of it",
        seconds: 5,
        move: "out",
        cut: ["blur", 0.6],
      },
    ],
    says: [
      {
        at: 0.4,
        seconds: 4.3,
        title: "quote-card",
        words: [
          "I killed four plants before this one. It is as tall as my son now.",
          "Karl, a customer since March",
        ],
      },
      {
        at: 5.3,
        seconds: 4.7,
        title: "quote-card",
        words: ["They wrapped it so well that it came through a storm.", "Lena, by post"],
      },
    ],
    music: ["waltz", 0.8],
  }),
};
