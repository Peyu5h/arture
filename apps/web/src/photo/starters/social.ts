import { box, framed, ground, type Made, shade, whole, words } from "./parts";

const SQUARE: Made["size"] = [1080, 1080];
const TALL: Made["size"] = [1080, 1350];
const STORY: Made["size"] = [1080, 1920];
const PAPER = "#f6f2e8";

export const quote: Made = {
  size: SQUARE,
  layers: () => [
    whole("forest", SQUARE, {
      develop: {
        contrast: -12,
        fade: 14,
        split: { shadows: "#26343c", lights: "#e9d9c0", amount: 40 },
      },
    }),
    words("The slow way\nis also a way.", {
      at: [540, 250],
      size: 124,
      font: "serif",
      color: PAPER,
      align: "center",
      line: 1,
      from: "middle",
    }),
    words("Notes from a walk, no. 14", { at: [540, 990], size: 28, color: PAPER, align: "center" }),
  ],
};

export const story: Made = {
  size: STORY,
  layers: () => [
    whole("boardwalk", STORY, { at: [0.5, 0.5], develop: { vibrance: 18 } }),
    words("out\nof\noffice", {
      at: [72, 200],
      size: 300,
      font: "grotesk",
      weight: 800,
      color: "#fdfcf7",
      line: 0.82,
      space: -0.04,
    }),
    box([72, 1640, 936, 2], "#fdfcf7", { name: "Line" }),
    words("Back on Monday the 14th", { at: [72, 1672], size: 42, color: "#fdfcf7", weight: 600 }),
    words("For anything that burns: Tomas", { at: [72, 1732], size: 34, color: "#fdfcf7" }),
  ],
};

export const tips: Made = {
  size: TALL,
  layers: () => [
    whole("plants", TALL, { at: [0.5, 1] }),
    words("5", {
      at: [40, -40],
      size: 620,
      font: "fat",
      color: "#fff6df",
      line: 1,
    }),
    words("plants you are\nallowed to forget", {
      at: [64, 1160],
      size: 84,
      font: "jakarta",
      weight: 800,
      color: "#1e2b1c",
      line: 1.02,
      space: -0.03,
    }),
  ],
};

export const thumbnail: Made = {
  size: [1280, 720],
  layers: () => [
    whole("tent", [1280, 720], {
      zoom: 1.35,
      at: [0.4, 1],
      develop: { exposure: 26, shadows: 20, vibrance: 22 },
    }),
    words("ALONE", { at: [44, 24], size: 300, font: "poster", color: "#ffb347", line: 1 }),
    words("FOR 7 NIGHTS", {
      at: [48, 340],
      size: 92,
      font: "poster",
      color: "#ffffff",
      line: 1,
      space: 0.01,
    }),
  ],
};

export const change: Made = {
  size: TALL,
  layers: () => [
    ground("#1a1c1b"),
    ...framed("kitchen-before", [0, 150, 534, 1050], { edge: "#1a1c1b" }),
    ...framed("kitchen", [546, 150, 534, 1050], { edge: "#1a1c1b" }),
    words("Before", { at: [36, 48], size: 60, font: "serif", color: PAPER, line: 1 }),
    words("After", {
      at: [1044, 48],
      size: 60,
      font: "serif",
      color: PAPER,
      align: "right",
      line: 1,
    }),
    words("Same room. New light, oak fronts, eleven days.", {
      at: [540, 1275],
      size: 32,
      color: "#c9c7be",
      align: "center",
      from: "middle",
    }),
  ],
};

export const hiring: Made = {
  size: SQUARE,
  layers: () => [
    whole("lens", SQUARE, { at: [0.5, 0] }),
    box([56, 452, 620, 572], "#10312b", { radius: 6, name: "Card" }),
    words("We need\nyour eye.", {
      at: [100, 492],
      size: 116,
      font: "soft",
      color: "#f2ead8",
      line: 0.98,
    }),
    words("Photographer, three days a week. Show us ten pictures, no letter needed.", {
      at: [102, 768],
      w: 480,
      size: 30,
      color: "#cfd8cc",
      line: 1.35,
    }),
    words("jobs@example.com", { at: [102, 930], size: 28, color: "#f2ead8", weight: 600 }),
  ],
};

export const grid: Made = {
  size: TALL,
  layers: () => [
    ground(PAPER),
    ...framed("shore", [40, 40, 490, 760], { at: [0.5, 0.6] }),
    ...framed("boards", [550, 40, 490, 370], { at: [0.5, 0.66] }),
    ...framed("picnic", [550, 430, 490, 370], { at: [0.5, 0.72] }),
    ...framed("pier", [40, 820, 1000, 360], { at: [0.5, 0.45] }),
    words("Nine days by the sea", {
      at: [40, 1222],
      size: 76,
      font: "serif",
      color: "#23211c",
      line: 1,
    }),
    words("July", { at: [1040, 1250], size: 34, color: "#23211c", align: "right" }),
  ],
};

export const banner: Made = {
  size: [1584, 396],
  layers: () => [
    whole("fjord", [1584, 396], { at: [0.5, 0.62], develop: { contrast: 8 } }),
    words("Maps, walks and quiet places", {
      at: [1520, 150],
      size: 64,
      font: "serif",
      color: "#1c2a36",
      align: "right",
      line: 1,
    }),
    words("Ines Roth, guide and writer", {
      at: [1520, 234],
      size: 26,
      color: "#1c2a36",
      align: "right",
    }),
  ],
};
