import {
  bonfire,
  cane,
  dhol,
  fields,
  kite,
  palms,
  pongal,
  rangoli,
  rays,
  sadya,
  snakeBoat,
  spool,
} from "@arture/assets/festive";
import { bow, box, dice, oval, put, stroke, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { HINDI, specks } from "./parts";

const KITES: string[][] = [
  ["#e4344a", "#ffb627", "#fff3d6", "#14505c"],
  ["#1f5fd0", "#ffd23f", "#ffffff", "#0f172a"],
  ["#e84a8a", "#ffc94a", "#ffffff", "#5a2a82"],
  ["#18977f", "#ffb627", "#fff3d6", "#c8213f"],
];
const LOOKS = ["sun", "eye", "cross", "stripe"] as const;

// a sky full of kites over the roofs
export function kiteSky() {
  const c = card(1080, 1350, { colors: ["#0f63a3", "#6fbfe8", "#ffe6b3"], angle: 180 });
  c.draw(
    "Clouds",
    (
      [
        [130, 520, 0.8],
        [900, 250, 0.8],
        [620, 760, 1.1],
        [90, 860, 0.7],
      ] as const
    ).flatMap(([x, y, s]) =>
      put(
        [
          ...oval(0, 0, 70, 44),
          ...oval(64, 10, 62, 34),
          ...oval(-64, 12, 56, 30),
          ...oval(20, -26, 52, 40),
        ],
        { x, y, size: s },
      ),
    ),
    "#ffffffd9",
  );
  const fly: [number, number, number, number, number][] = [
    [620, 120, 0.44, 14, 0],
    [60, 620, 0.3, -18, 1],
    [820, 560, 0.24, 20, 2],
    [440, 560, 0.2, -10, 3],
  ];
  c.draw(
    "Threads",
    fly.flatMap(([x, y, s], i) =>
      stroke(
        bow([x + 400 * s, y + 780 * s], [500 + i * 60, 1240], i % 2 ? 0.12 : -0.12).map((b) => b.p),
        2.4,
      ),
    ),
    "#ffffffcc",
  );
  for (const [x, y, size, turn, i] of fly)
    c.art("Kite", kite(KITES[i], LOOKS[i]), { x, y, size, turn });
  const d = dice(6);
  c.draw(
    "Roofs",
    times(8, (i) => {
      const x = i * 140 - 20;
      const top = 1130 + d.from(0, 90);
      return [...box(x, top, 150, 240), ...box(x + 20, top - 26, 40, 30)];
    }).flat(),
    "#7c2f2a",
  );
  c.draw(
    "Near roofs",
    times(6, (i) => box(i * 190 - 40, 1230 + d.from(0, 50), 200, 160)).flat(),
    "#4f1a22",
  );
  c.write("Title", "मकर\nसंक्रांति", "Yatra One", 176, [70, 250, 760], "#ffffff", {
    align: "left",
    lineHeight: 1.05,
    shadow: { x: 0, y: 8, blur: 0, color: "#14508c" },
  });
  c.write("Wish", "तिळगुळ घ्या, गोड गोड बोला", HINDI, 56, [540, 1306, 1000], "#ffe6b3");
  return c.ops;
}

// the shout when a thread is cut
export function kaiPoChe() {
  const c = card(1080, 1080, "#ffd23f");
  c.art("Kite", kite(["#e4344a", "#1f5fd0", "#ffffff", "#ff8a1f"], "cross"), {
    x: 690,
    y: -70,
    size: 0.84,
    turn: 26,
  });
  c.art("Spool", spool("#1f5fd0"), { x: 30, y: 830, size: 0.42, turn: -14 });
  c.write("Title", "કાઇ\nપો છે!", "Baloo Bhai 2", 270, [60, 420, 900], "#0f172a", {
    align: "left",
    lineHeight: 0.94,
    weight: 800,
  });
  c.write("Wish", "Happy Uttarayan", "Archivo Black", 54, [1010, 1006, 620], "#0f172a", {
    align: "right",
  });
  return c.ops;
}

// the fire in the yard
export function lohri() {
  const c = card(1080, 1350, { colors: ["#150b2e", "#3d1140", "#8c2b2b"], angle: 180 });
  c.draw(
    "Glow",
    oval(540, 880, 560),
    { colors: ["#ff9f4599", "#ff9f4500"], radial: true },
    { blend: "screen" },
  );
  c.draw("Sparks", specks([180, 300, 720, 560], 90, 5, 21), "#ffc24a");
  c.art("Fire", bonfire(), { x: 200, y: 490, size: 0.68 });
  c.art("Drum", dhol(), { x: 30, y: 1060, size: 0.3, turn: -8 });
  c.art("Second drum", dhol(["#0f7173", "#f8e9c8", "#ffb627", "#fff3d6"]), {
    x: 700,
    y: 1020,
    size: 0.3,
    turn: 8,
  });
  c.write("Title", "ਲੋਹੜੀ", "Baloo Paaji 2", 260, [540, 300, 1000], "#ffd98a", { weight: 800 });
  c.write("Wish", "ਲੋਹੜੀ ਦੀਆਂ ਲੱਖ ਲੱਖ ਵਧਾਈਆਂ", "Tiro Gurmukhi", 60, [540, 420, 980], "#fff3d6");
  c.write("English", "Warm wishes on Lohri", "Fraunces", 42, [540, 1310, 900], "#ffd98a");
  return c.ops;
}

// the pot boils over between two canes
export function pongalPot() {
  const c = card(1080, 1080, "#ffb81f");
  c.draw("Beams", rays(28, 1100, 540, 560), "#ffc848");
  c.draw("Sun", oval(540, 540, 330), "#ffe48a");
  for (const x of [40, 790]) c.art("Cane", cane(), { x, y: 150, size: 0.66 });
  c.art("Pot", pongal(), { x: 270, y: 310, size: 0.54 });
  c.draw("Floor", box(0, 840, 1080, 240), "#a81e2d");
  c.art("Kolam", rangoli.kolam(["#ffffff", "#ffd061"]), { x: 890, y: 850, size: 0.16 });
  c.art("Kolam left", rangoli.kolam(["#ffffff", "#ffd061"]), { x: 30, y: 850, size: 0.16 });
  c.write("Title", "பொங்கலோ பொங்கல்!", "Baloo Thambi 2", 86, [540, 146, 1064], "#8c1230", {
    weight: 800,
  });
  c.write("Wish", "இனிய பொங்கல்\nநல்வாழ்த்துகள்", "Arima", 64, [540, 930, 680], "#fff3d6", {
    lineHeight: 1.25,
  });
  return c.ops;
}

// rice flour lines on a dark doorstep
export function pongalKolam() {
  const c = card(1080, 1350, "#7a1f1a");
  c.draw(
    "Dots",
    times(14, (i) => times(17, (j) => oval(48 + i * 76, 62 + j * 76, 4)).flat()).flat(),
    "#ffffff33",
  );
  c.art("Kolam", rangoli.kolam(["#fffaf0", "#ffb627"]), { x: 90, y: 60, size: 0.9 });
  c.draw("Sill", box(0, 980, 1080, 370), "#fff3d6");
  c.draw("Sill edge", box(0, 980, 1080, 14), "#ffb627");
  c.write("Title", "Happy Pongal", "Instrument Serif", 156, [540, 1156, 1000], "#7a1f1a");
  c.write("Tamil", "இனிய பொங்கல் நல்வாழ்த்துகள்", "Tiro Tamil", 48, [540, 1250, 960], "#a8541f");
  return c.ops;
}

// the boat race, in flat layers
export function onamBoat() {
  const c = card(1080, 1350, "#ffe9b8");
  c.draw("Sun", oval(760, 430, 170), "#f2711c");
  c.art("Hills", fields(1080, 420, ["#9cc26a", "#4f9a3b"]), { y: 560 });
  c.art("Palms", palms("#0c4a3c"), { x: 20, y: 320, size: 0.6 });
  c.draw("Water", box(0, 890, 1080, 460), "#0f7f86");
  c.draw(
    "Ripples",
    times(6, (i) =>
      stroke(
        [
          [(i * 263) % 900, 910 + i * 28],
          [((i * 263) % 900) + 90, 902 + i * 28],
          [((i * 263) % 900) + 200, 912 + i * 28],
        ],
        (t) => 8 * Math.sin(Math.PI * t) + 1,
      ),
    ).flat(),
    "#6fc7c4",
  );
  c.art("Boat", snakeBoat(), { x: 20, y: 680, size: 0.62 });
  c.write("Title", "ഓണാശംസകൾ", "Manjari", 128, [540, 200, 1020], "#8c1230", { weight: 400 });
  c.write("Wish", "Happy Onam", "Abril Fatface", 104, [540, 1190, 900], "#ffe9b8");
  c.write(
    "Small line",
    "Flowers at the door, a feast on a leaf",
    "Geist",
    36,
    [540, 1270, 900],
    "#ffffff",
  );
  return c.ops;
}

// rings of flowers and a leaf laid for lunch
export function onamFeast() {
  const c = card(1080, 1080, "#fffaf0");
  c.art("Flower carpet", rangoli.pookalam(), { x: 610, y: -390, size: 0.92 });
  c.art(
    "Flowers below",
    rangoli.pookalam(["#2f7a33", "#fff3d6", "#f2711c", "#ffc94a", "#c81e4a"]),
    { x: -360, y: 620, size: 0.72 },
  );
  c.art("Feast", sadya(), { x: 330, y: 660, size: 0.5, turn: -6 });
  c.write("Title", "Happy\nOnam", "Abril Fatface", 190, [70, 300, 760], "#1f5f2a", {
    align: "left",
    lineHeight: 0.94,
  });
  c.write("Malayalam", "ഏവർക്കും ഓണാശംസകൾ", "Manjari", 52, [74, 590, 700], "#8c1230", {
    align: "left",
  });
  return c.ops;
}
