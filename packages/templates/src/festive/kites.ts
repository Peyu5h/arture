import { bow, type Ink, oval, type Pt, poly, put, stroke, times } from "@arture/assets/pen";
import { card } from "./card";
import { petal, wheel } from "./ornament";

const [INK, CREAM, RED, SUN, PINK, BLUE] = [
  "#16294f",
  "#fff7e4",
  "#e23a2e",
  "#ffc02e",
  "#ea3f80",
  "#1f6fd0",
];
const c = card(1240, 1754, { colors: ["#4fb4e6", "#a9def0", "#fdf0cf"], angle: 180 });

const cloud = (x: number, y: number, k: number): Ink => [
  ...oval(x, y, 92 * k, 46 * k),
  ...oval(x - 82 * k, y + 20 * k, 66 * k, 30 * k),
  ...oval(x + 88 * k, y + 18 * k, 74 * k, 34 * k),
];
c.draw(
  "Clouds",
  [
    ...cloud(180, 520, 1),
    ...cloud(1090, 610, 1.15),
    ...cloud(640, 906, 0.8),
    ...cloud(130, 1020, 0.7),
  ],
  "#ffffffb3",
);

// paper kites on bamboo: four panels, a pattern, a tail and the string they pull
type Kite = {
  x: number;
  y: number;
  r: number;
  turn: number;
  ink: [string, string, string, string];
  to: Pt;
  bend: number;
  look: "sun" | "eyes" | "bands";
};
function kite({ x, y, r, turn, ink, to, bend, look }: Kite) {
  const lay = (i: Ink) => put(i, { x, y, turn, size: r / 100 });
  c.group("Kite", () => {
    const end = put(oval(0, 100, 1), { x, y, turn, size: r / 100 })[0]!.at;
    c.draw(
      "String",
      stroke(
        bow([end[0], end[1]], to, bend, 26).map((l) => l.p),
        3.2,
      ),
      "#16294fb3",
    );
    c.draw(
      "Tail",
      lay([
        ...poly([0, 88], [-34, 142], [-6, 132]),
        ...poly([0, 88], [34, 142], [6, 132]),
        ...poly([0, 90], [-10, 156], [10, 156]),
      ]),
      ink[2],
    );
    c.draw("Left half", lay(poly([0, -100], [0, 100], [-84, 0])), ink[0]);
    c.draw("Right half", lay(poly([0, -100], [84, 0], [0, 100])), ink[1]);
    if (look === "sun") {
      c.draw("Sun petals", lay(wheel(12, petal(30, 15, 0.7), { x: 0, y: -4, r: 20 })), ink[2]);
      c.draw("Sun", lay(oval(0, -4, 19)), ink[3]);
    } else if (look === "eyes") {
      c.draw("Eyes", lay([...oval(-30, -8, 19), ...oval(30, -8, 19)]), ink[3]);
      c.draw(
        "Eye hearts",
        lay([
          ...oval(-30, -8, 8),
          ...oval(30, -8, 8),
          ...poly([-16, 36], [0, 60], [16, 36], [0, 44]),
        ]),
        INK,
      );
    } else {
      c.draw(
        "Bands",
        lay([
          ...poly(
            [0, -58],
            [49, 0],
            [0, 58],
            [-49, 0],
            [-34, 0],
            [0, 40],
            [34, 0],
            [0, -40],
            [-34, 0],
            [-49, 0],
          ),
          ...poly([0, -22], [19, 0], [0, 22], [-19, 0]),
        ]),
        ink[2],
      );
    }
    c.draw(
      "Bamboo",
      lay([
        ...poly([-1.6, -100], [1.6, -100], [1.6, 100], [-1.6, 100]),
        ...stroke(
          [
            [-84, 0],
            [-46, -22],
            [0, -30],
            [46, -22],
            [84, 0],
          ],
          3,
        ),
      ]),
      "#7a4a1f",
    );
  });
}
const hand: Pt = [620, 1800];
kite({
  x: 640,
  y: 660,
  r: 290,
  turn: 14,
  ink: [RED, "#f4603f", SUN, CREAM],
  to: hand,
  bend: 0.12,
  look: "sun",
});
kite({
  x: 236,
  y: 836,
  r: 168,
  turn: -22,
  ink: [BLUE, "#3f8fe6", CREAM, SUN],
  to: hand,
  bend: -0.16,
  look: "eyes",
});
kite({
  x: 1050,
  y: 916,
  r: 150,
  turn: 30,
  ink: [SUN, "#ffd76a", PINK, RED],
  to: hand,
  bend: 0.2,
  look: "bands",
});
kite({
  x: 1106,
  y: 432,
  r: 92,
  turn: 24,
  ink: [PINK, "#f46ba0", CREAM, INK],
  to: hand,
  bend: 0.16,
  look: "eyes",
});
kite({
  x: 142,
  y: 420,
  r: 80,
  turn: -16,
  ink: ["#2a9d62", "#48b97d", SUN, CREAM],
  to: hand,
  bend: -0.12,
  look: "bands",
});

// roofs of the old town
c.group("Rooftops", () => {
  const roof = (list: [number, number, number][], foot: number) =>
    list.flatMap(([x, y, w]) => poly([x, y], [x + w, y], [x + w, foot], [x, foot]));
  c.draw(
    "Far roofs",
    [
      ...roof(
        [
          [0, 1240, 190],
          [170, 1190, 150],
          [300, 1256, 220],
          [500, 1214, 130],
          [610, 1262, 210],
          [800, 1200, 160],
          [940, 1246, 180],
          [1100, 1180, 140],
        ],
        1400,
      ),
      ...oval(245, 1190, 44, 52),
      ...oval(1170, 1180, 46, 56),
    ],
    "#e39a6b",
  );
  c.draw(
    "Near roofs",
    roof(
      [
        [0, 1318, 260],
        [240, 1286, 170],
        [390, 1330, 480],
        [850, 1290, 190],
        [1020, 1322, 220],
      ],
      1754,
    ),
    INK,
  );
  c.draw(
    "Parapets",
    times(62, (i) =>
      i % 2 ? [] : poly([i * 20, 1306], [i * 20 + 20, 1306], [i * 20 + 20, 1336], [i * 20, 1336]),
    ).flat(),
    INK,
  );
});

const HINDI = "Tiro Devanagari Hindi";
c.write("Title", "मकर संक्रांति", "Amita", 164, [620, 232, 1140], INK);
c.write("Welcome", "पतंग, तिल-गुड़ और छत पर पूरा दिन", HINDI, 48, [620, 336, 900], INK);
c.group("Date and time", () => {
  c.write("Day", "शुक्रवार", HINDI, 50, [320, 1486, 320], CREAM);
  c.write("Month", "जनवरी", HINDI, 40, [620, 1424, 240], CREAM);
  c.write("Date", "१५", "Amita", 104, [620, 1532, 240], SUN);
  c.write("Time", "सुबह ९ बजे", HINDI, 50, [920, 1486, 320], CREAM);
});
c.write("Address", "छत, २७ हवेली रोड, चाँदनी चौक, दिल्ली ११०००६", HINDI, 44, [620, 1648, 1060], CREAM);

export default c.ops;
