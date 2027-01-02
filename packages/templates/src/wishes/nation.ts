import {
  balloons,
  brush,
  dove,
  gate,
  kite,
  ribbon,
  spokes,
  TRICOLOUR,
} from "@arture/assets/festive";
import { box, oval, put, soft, stroke, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { HINDI } from "./parts";

const [SAFFRON, WHITE, GREEN, NAVY] = TRICOLOUR as [string, string, string, string];

// colours in the sky over the gate
export function republic() {
  const c = card(1080, 1350, { colors: ["#bfe0f2", "#eef6f8", "#fff3df"], angle: 180 });
  c.art("Ribbon of colour", ribbon(), { x: -40, y: 230, size: 0.74 });
  c.art("Gate", gate(), { x: 300, y: 700, size: 0.48 });
  c.draw("Ground", box(0, 1180, 1080, 170), NAVY);
  c.draw(
    "Trees",
    times(18, (i) => (i > 5 && i < 12 ? [] : oval(20 + i * 62, 1150 + (i % 3) * 8, 52, 60))).flat(),
    "#2f7a4a",
  );
  for (const [x, y, s] of [
    [90, 590, 0.14],
    [800, 640, 0.17],
    [640, 620, 0.1],
  ] as const)
    c.art("Dove", dove(), { x, y, size: s });
  c.write("Title", "26 JANUARY", "Archivo Black", 108, [540, 170, 1000], NAVY);
  c.write("Hindi", "गणतंत्र दिवस की हार्दिक शुभकामनाएँ", HINDI, 50, [540, 250, 1000], "#7a3a12");
  c.write("Wish", "Happy Republic Day", "Instrument Serif", 72, [540, 1290, 900], "#ffffff");
  return c.ops;
}

// a day in type
export function freedomType() {
  const c = card(1080, 1080, "#fbf7ee");
  c.art("Brush strokes", brush(["#ff8a1f", "#f0e9da", "#138a3c"]), { x: -60, y: 180, size: 0.86 });
  c.draw("Wheel", spokes(540, 445, 74), NAVY);
  c.write("Title", "FREEDOM", "Anton", 250, [540, 940, 1040], NAVY, { spacing: 4 });
  c.write("Wish", "Happy Independence Day", "Geist", 40, [540, 1020, 900], "#4a5066");
  c.write("Hindi", "स्वतंत्रता दिवस की शुभकामनाएँ", HINDI, 46, [540, 130, 900], "#7a3a12");
  return c.ops;
}

// kites on the fifteenth
export function freedomKites() {
  const c = card(1080, 1920, { colors: ["#1877bb", "#8ccdec", "#fdf3df"], angle: 180 });
  c.draw(
    "Clouds",
    (
      [
        [200, 640, 1.3],
        [880, 150, 1],
        [700, 1120, 1.4],
        [120, 1260, 1],
      ] as const
    ).flatMap(([x, y, s]) =>
      put([...oval(0, 0, 70, 44), ...oval(64, 10, 62, 34), ...oval(-64, 12, 56, 30)], {
        x,
        y,
        size: s,
      }),
    ),
    "#ffffffd9",
  );
  c.art("Large kite", kite([SAFFRON, WHITE, GREEN, NAVY], "cross"), {
    x: 500,
    y: 560,
    size: 0.72,
    turn: 16,
  });
  c.art("Green kite", kite([GREEN, WHITE, SAFFRON, NAVY], "sun"), {
    x: 60,
    y: 760,
    size: 0.42,
    turn: -16,
  });
  c.art("White kite", kite([WHITE, SAFFRON, GREEN, NAVY], "stripe"), {
    x: 300,
    y: 1200,
    size: 0.34,
    turn: 10,
  });
  c.write("Title", "15", "Anton", 420, [60, 480, 600], "#ffffff", { align: "left" });
  c.write("Month", "AUGUST", "Anton", 150, [420, 474, 640], NAVY, { align: "left" });
  c.write("Hindi", "स्वतंत्रता दिवस", "Rozha One", 140, [540, 1690, 1020], NAVY);
  c.write("Wish", "जय हिन्द", HINDI, 76, [540, 1810, 900], "#0d6b2e");
  return c.ops;
}

// a round photo with the colours round it, for a profile or a status
export function freedomPhoto() {
  const c = card(1080, 1080, NAVY);
  c.draw("Saffron ring", oval(540, 440, 380), SAFFRON);
  c.draw("White ring", oval(540, 440, 352), WHITE);
  c.draw("Green ring", oval(540, 440, 324), GREEN);
  c.photo("youth", [244, 144, 592, 592], CUT.round, "#dfeaf7");
  c.art("Balloons", balloons(), { x: 800, y: 60, size: 0.28 });
  c.art("Balloons on the left", balloons(), { x: 20, y: 60, size: 0.28 });
  c.draw("Name plate", soft(170, 720, 740, 130, 65), WHITE);
  c.write("Name", "Aarav Kulkarni", "DM Serif Display", 66, [540, 808, 700], NAVY);
  c.write("Title", "Happy Independence Day", "Archivo Black", 56, [540, 944, 1000], WHITE);
  c.write("Wish", "जय हिन्द", HINDI, 60, [540, 1024, 900], SAFFRON);
  return c.ops;
}

// a dove and nothing loud
export function republicCalm() {
  const c = card(1080, 1080, "#d9e6f3");
  c.draw(
    "Saffron line",
    stroke(
      [
        [0, 760],
        [360, 700],
        [720, 800],
        [1080, 720],
      ],
      26,
    ),
    SAFFRON,
  );
  c.draw(
    "Green line",
    stroke(
      [
        [0, 830],
        [360, 770],
        [720, 870],
        [1080, 790],
      ],
      26,
    ),
    GREEN,
  );
  c.art("Dove", dove("#ffffff", "#b4c8de"), { x: 240, y: 110, size: 0.62 });
  c.write("Title", "Republic Day", "Instrument Serif", 140, [540, 980, 1000], NAVY);
  c.write("Wish", "26 JANUARY", "Geist", 34, [540, 90, 900], "#46536f", { spacing: 10 });
  return c.ops;
}
