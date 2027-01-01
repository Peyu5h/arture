import { box, framed, ground, loose, type Made, oval, shade, whole, words } from "./parts";

const SQUARE: Made["size"] = [1080, 1080];
// white stays white, and all that is less gets a good deal darker
const DEEPER: [number, number][] = [
  [0, 0],
  [0.8, 0.3],
  [0.96, 0.9],
  [1, 1],
];
const TALL: Made["size"] = [1080, 1350];

// white things on white paper take the colour of what they are multiplied onto
export const sale: Made = {
  size: SQUARE,
  layers: () => [
    ground("#e8b23a"),
    words("QUIET", {
      at: [540, 30],
      size: 430,
      font: "poster",
      color: "#1b1a17",
      align: "center",
      line: 1,
    }),
    loose("headphones", [-20, 340, 1120, 630], {
      blend: "multiply",
      develop: { curves: { rgb: DEEPER } },
    }),
    words("Three days only", { at: [64, 916], size: 40, color: "#1b1a17", weight: 600 }),
    words("All headphones, until Sunday evening", { at: [64, 970], size: 30, color: "#1b1a17" }),
    oval([806, 806, 210, 210], "#1b1a17"),
    words("30%\nless", {
      at: [911, 911],
      size: 58,
      font: "grotesk",
      color: "#e8b23a",
      align: "center",
      line: 0.95,
      from: "middle",
    }),
  ],
};

export const product: Made = {
  size: TALL,
  layers: () => [
    ground("#dfe3dc"),
    loose("side", [-330, 360, 1440, 810], { blend: "multiply" }),
    words("Model Two", { at: [64, 64], size: 132, font: "serif", color: "#22302a", line: 1 }),
    words("Folds flat. Plays for two days.\nWeighs less than an apple.", {
      at: [68, 210],
      size: 32,
      color: "#22302a",
      line: 1.35,
    }),
    box([64, 1180, 952, 2], "#22302a", { name: "Line" }),
    words("149", { at: [64, 1208], size: 84, font: "serif", color: "#22302a", line: 1 }),
    words("In white and in black", {
      at: [1016, 1232],
      size: 30,
      color: "#22302a",
      align: "right",
    }),
  ],
};

export const launch: Made = {
  size: [1920, 1080],
  layers: () => [
    ground("#f3efe6"),
    loose("books", [430, 0, 1920, 1080], { blend: "multiply" }),
    shade([430, 0, 560, 1080], "#f3efe6", 270, "ff"),
    words("Listen to\na whole shelf", {
      at: [110, 120],
      size: 128,
      font: "soft",
      color: "#23324a",
      line: 1,
    }),
    words("12,000 books, read aloud.\nThe first month is free.", {
      at: [114, 410],
      size: 38,
      color: "#23324a",
      line: 1.35,
    }),
    box([112, 560, 300, 76], "#23324a", { radius: 8, name: "Button" }),
    words("Start listening", {
      at: [262, 598],
      size: 30,
      color: "#f3efe6",
      align: "center",
      from: "middle",
      weight: 600,
    }),
  ],
};

export const rent: Made = {
  size: TALL,
  layers: () => [
    ground("#f4f1ea"),
    ...framed("kitchen", [48, 48, 984, 850], { radius: 6, at: [0.5, 0.52] }),
    words("To let", { at: [48, 936], size: 148, font: "soft", color: "#1f2a26", line: 1 }),
    words("Three rooms on the\nsecond floor, with a kitchen\nfor twelve", {
      at: [1032, 952],
      size: 34,
      color: "#1f2a26",
      align: "right",
      line: 1.3,
    }),
    box([48, 1160, 984, 2], "#1f2a26", { name: "Line" }),
    ...(
      [
        ["From", "1 September"],
        ["Size", "84 m²"],
        ["A month", "1,150"],
        ["See it", "Saturday, 2 pm"],
      ] as const
    ).flatMap(([what, is], i) => [
      words(what, { at: [48 + i * 246, 1190], size: 24, color: "#7b8078" }),
      words(is, { at: [48 + i * 246, 1226], size: 32, color: "#1f2a26", weight: 600 }),
    ]),
  ],
};

export const thanks: Made = {
  size: [1500, 1050],
  layers: () => [
    whole("window", [1500, 1050], { at: [0.5, 0.42], develop: { exposure: -12, saturation: -18 } }),
    shade([0, 0, 1500, 1050], "#0c100e", 180, "d0"),
    words("Thank you for ordering from a small shop", {
      at: [90, 560],
      w: 900,
      size: 96,
      font: "serif",
      color: "#f5f2e9",
      line: 1.02,
    }),
    words("Water it when the soil is dry, not before. Questions: hello@example.com", {
      at: [94, 890],
      w: 760,
      size: 30,
      color: "#d9d8cf",
      line: 1.4,
    }),
  ],
};
