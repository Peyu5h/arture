import { box, framed, ground, type Made, shade, whole, words } from "./parts";

const POSTER: Made["size"] = [1240, 1754];
const PAPER = "#f4efe3";

export const gig: Made = {
  size: POSTER,
  layers: () => [
    whole("stage", POSTER, {
      at: [0.5, 0.6],
      develop: { duotone: ["#1a0b2e", "#ff6a3d"], contrast: 20, grain: 18 },
    }),
    words("LOW TIDE", {
      at: [620, 70],
      size: 356,
      font: "poster",
      color: PAPER,
      align: "center",
      line: 1,
    }),
    words("with Small Hours and Ada Finn", {
      at: [620, 470],
      size: 46,
      color: PAPER,
      align: "center",
      weight: 600,
    }),
    words("Fri 9 May", { at: [70, 1560], size: 86, font: "grotesk", color: PAPER, line: 1 }),
    words("The Old Pump House\nDoors at 7, music at 8", {
      at: [1170, 1560],
      size: 38,
      color: PAPER,
      align: "right",
      line: 1.25,
    }),
  ],
};

export const workshop: Made = {
  size: POSTER,
  layers: () => [
    ground("#c65a2e"),
    ...framed("roots", [70, 430, 1100, 920], { at: [0.5, 0.42] }),
    words("Repot\nwith us", {
      at: [64, 40],
      size: 220,
      font: "soft",
      weight: 600,
      color: "#fbeedd",
      line: 0.86,
      space: -0.03,
    }),
    words("Bring a plant that has outgrown its home. We bring soil, pots and tea.", {
      at: [70, 1392],
      w: 640,
      size: 42,
      color: "#fbeedd",
      line: 1.25,
    }),
    words("Sunday\n18 April\n11 to 2", {
      at: [1170, 1380],
      size: 62,
      font: "soft",
      weight: 600,
      color: "#fbeedd",
      align: "right",
      line: 1.1,
    }),
    words("Glasshouse, Mill Lane 4. Free, children welcome.", {
      at: [70, 1650],
      size: 32,
      color: "#fbeedd",
    }),
  ],
};

export const cover: Made = {
  size: [1240, 1624],
  layers: () => [
    whole("aurora", [1240, 1624], { at: [0.42, 0.5], develop: { vibrance: 12 } }),
    words("NORTH", {
      at: [620, 60],
      size: 336,
      font: "luxe",
      weight: 800,
      color: "#eafbe9",
      align: "center",
      line: 1,
      space: -0.02,
    }),
    words("Issue 12", { at: [70, 486], size: 30, color: "#eafbe9", weight: 600 }),
    words("Winter", { at: [1170, 486], size: 30, color: "#eafbe9", weight: 600, align: "right" }),
    shade([0, 1000, 1240, 624], "#050b12", 180, "e0"),
    words("The night shift", {
      at: [70, 1290],
      size: 118,
      font: "serif",
      color: "#ffffff",
      line: 1,
    }),
    words("Eleven people who wait for green light, and what they do until it comes", {
      at: [74, 1426],
      w: 760,
      size: 36,
      color: "#dbe5e3",
      line: 1.3,
    }),
  ],
};

export const record: Made = {
  size: [1400, 1400],
  layers: () => [
    ground("#efe7d6"),
    ...framed("pier", [200, 200, 1000, 1000], {
      round: true,
      at: [0.5, 0.4],
      develop: { duotone: ["#2b1a12", "#f2b65a"], grain: 20 },
    }),
    words("Harbour Lights", { at: [70, 60], size: 72, font: "grotesk", color: "#2b1a12", line: 1 }),
    words("Ada Finn", {
      at: [1330, 60],
      size: 72,
      font: "grotesk",
      color: "#2b1a12",
      align: "right",
      line: 1,
    }),
    words("Side A  Low water, Rope, The last ferry", {
      at: [70, 1290],
      size: 30,
      color: "#2b1a12",
    }),
    words("Side B  Salt, Mind the gap, Home", {
      at: [1330, 1290],
      size: 30,
      color: "#2b1a12",
      align: "right",
    }),
  ],
};

export const postcard: Made = {
  size: [1800, 1200],
  layers: () => [
    ground("#fbf8f0"),
    ...framed("boats", [48, 48, 1704, 1104], {
      at: [0.4, 0.5],
      develop: { vibrance: 14, temperature: 8 },
    }),
    words("Greetings", {
      at: [900, 110],
      size: 250,
      font: "hand",
      weight: 700,
      color: "#fbf8f0",
      align: "center",
      line: 1,
      rotation: -4,
    }),
    words("from where the boats sleep in", {
      at: [900, 370],
      size: 48,
      color: "#fbf8f0",
      align: "center",
      weight: 600,
    }),
  ],
};

export const instant: Made = {
  size: [1080, 1300],
  layers: () => [
    ground("#d9d4c7"),
    box([100, 90, 880, 1080], "#fdfcf8", { rotation: -2, name: "Paper", radius: 4 }),
    ...framed("picnic", [148, 138, 784, 784], {
      rotation: -2,
      at: [0.5, 0.68],
      develop: { fade: 18, temperature: 14, contrast: -8 },
    }),
    words("lunch, day three", {
      at: [548, 1040],
      size: 96,
      font: "hand",
      color: "#2c2a26",
      align: "center",
      from: "middle",
      rotation: -2,
    }),
  ],
};

export const calendar: Made = {
  size: POSTER,
  layers: () => {
    const first = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const skip = (first.getDay() + 6) % 7;
    const at = (i: number) => 142 + i * 160;
    return [
      ground(PAPER),
      ...framed("cabins", [70, 70, 1100, 700], { at: [0.62, 0.5] }),
      words(first.toLocaleString("en", { month: "long" }), {
        at: [66, 800],
        size: 170,
        font: "serif",
        color: "#22252b",
        line: 1,
      }),
      words(`${first.getFullYear()}`, {
        at: [1170, 880],
        size: 60,
        font: "serif",
        color: "#22252b",
        align: "right",
        line: 1,
      }),
      ...["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) =>
        words(d, { at: [at(i), 1020], size: 26, color: "#85827a", align: "center" }),
      ),
      box([70, 1066, 1100, 2], "#22252b", { name: "Line" }),
      ...Array.from({ length: days }, (_, d) => {
        const i = d + skip;
        const end = i % 7 > 4;
        return words(`${d + 1}`, {
          at: [at(i % 7), 1092 + Math.floor(i / 7) * 100],
          size: 52,
          font: "grotesk",
          weight: 500,
          color: end ? "#b4432c" : "#22252b",
          align: "center",
          line: 1,
        });
      }),
    ];
  },
};

export const contact: Made = {
  size: [1600, 1300],
  layers: () => {
    const all = [
      "forest",
      "mug",
      "aurora",
      "fjord",
      "tent",
      "cabins",
      "boats",
      "shore",
      "beams",
    ] as const;
    return [
      ground("#131313"),
      words("Roll 07", { at: [50, 40], size: 44, font: "mono", color: "#e9e5da", line: 1 }),
      words("north, february", {
        at: [1550, 40],
        size: 44,
        font: "mono",
        color: "#8f8b82",
        align: "right",
        line: 1,
      }),
      ...all.flatMap((name, i) => {
        const [x, y] = [50 + (i % 3) * 510, 120 + Math.floor(i / 3) * 385];
        return [
          ...framed(name, [x, y, 480, 320], {
            edge: "#131313",
            develop: { mono: true, contrast: 14, grain: 16 },
          }),
          words(`${i + 1}`.padStart(2, "0"), {
            at: [x, y + 330],
            size: 22,
            font: "mono",
            color: i === 4 ? "#ff7a3c" : "#8f8b82",
          }),
        ];
      }),
      box([550, 495, 500, 340], "#ffffff00", { line: ["#ff7a3c", 5], name: "The one" }),
    ];
  },
};

export const recipe: Made = {
  size: [1240, 1754],
  layers: () => [
    ground("#eef1e4"),
    ...framed("picnic", [0, 0, 1240, 900], { at: [0.5, 0.68] }),
    words("Sandwiches for\na windy day", {
      at: [70, 950],
      size: 128,
      font: "soft",
      weight: 600,
      color: "#2d3a22",
      line: 0.96,
      space: -0.02,
    }),
    words("Serves four, 15 minutes", {
      at: [1170, 1160],
      size: 30,
      color: "#5d6a4f",
      align: "right",
    }),
    box([70, 1236, 1100, 2], "#2d3a22", { name: "Line" }),
    words("4 long rolls\n200 g soft cheese\n1 head of lettuce\n4 tomatoes\nSalt, oil, a lemon", {
      at: [70, 1276],
      size: 36,
      color: "#2d3a22",
      line: 1.5,
    }),
    words(
      "Salt the tomatoes first and let them wait. Spread cheese on both halves, so that the bread stays dry. Lettuce goes under the tomatoes. Lemon and oil at the very end, then wrap each one tightly in paper.",
      { at: [560, 1276], w: 610, size: 36, color: "#2d3a22", line: 1.5 },
    ),
  ],
};
