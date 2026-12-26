import {
  bow,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  ring,
  round,
  stroke,
  times,
} from "@arture/assets/pen";
import { card } from "./card";
import { GOLD, hang, marigold, petal } from "./ornament";

const [CREAM, RED, INK] = ["#fff5e0", "#c8152d", "#4d0b16"];
const c = card(1240, 1754, CREAM);

c.group("Toran", () => {
  const leaf = petal(150, 52, 0.8, 0.4);
  c.draw(
    "Mango leaves",
    times(14, (i) => put(leaf, { x: 46 + i * 88, y: -10, turn: 180 })).flat(),
    { colors: ["#256029", "#4f9a3b"], angle: 180 },
  );
  c.draw(
    "Leaf ribs",
    times(14, (i) => poly([44 + i * 88, -4], [48 + i * 88, -4], [46 + i * 88, 118])).flat(),
    "#cfe39a",
  );
  const swags = times(4, (i) => hang([i * 310, 8], [i * 310 + 310, 8], 96, 32)).flat();
  const ends = times(5, (k) => times(5 + (k % 2) * 3, (i): Pt => [k * 310, 24 + i * 34])).flat();
  const [a, b, d] = marigold(swags, 25);
  c.draw("Marigolds", a, "#d2540d");
  c.draw("Marigold petals", b, "#f58a16");
  c.draw("Marigold hearts", d, "#ffc02e");
  const [e, f, g] = marigold(ends, 26);
  c.draw("Hanging marigolds", e, "#cf9408");
  c.draw("Hanging petals", f, "#fbbd1c");
  c.draw("Hanging hearts", g, "#ffe27e");
});

// a wide satin ribbon across the door, tied in a bow
const SATIN = { colors: ["#e8233f", "#ff5a6d", "#c8152d", "#8d0a1c"], angle: 180 };
const loop = (s: 1 | -1): Ink => {
  const p: Pt[] = [
    [0, 0],
    [70, -96],
    [190, -176],
    [318, -168],
    [372, -78],
    [342, 36],
    [232, 92],
    [96, 66],
  ];
  return round(
    p.map(([x, y]): Pt => [620 + s * x, 1010 + y]),
    5,
  );
};
const inside = (s: 1 | -1): Ink => {
  const p: Pt[] = [
    [92, -26],
    [180, -108],
    [276, -118],
    [306, -62],
    [276, 6],
    [190, 34],
  ];
  return round(
    p.map(([x, y]): Pt => [620 + s * x, 1010 + y]),
    5,
  );
};
const tail = (s: 1 | -1): Ink => {
  const p: Pt[] = [
    [-18, 10],
    [60, 24],
    [148, 150],
    [206, 336],
    [150, 300],
    [92, 356],
    [54, 190],
  ];
  return poly(...p.map(([x, y]): Pt => [620 + s * x, 1010 + y]));
};
c.group("Ribbon", () => {
  c.draw("Band", poly([-10, 958], [1250, 958], [1250, 1062], [-10, 1062]), SATIN);
  c.draw(
    "Gold edges",
    [
      ...poly([-10, 964], [1250, 964], [1250, 970], [-10, 970]),
      ...poly([-10, 1050], [1250, 1050], [1250, 1056], [-10, 1056]),
    ],
    "#ffd98a",
  );
  c.draw("Tails", [...tail(1), ...tail(-1)], {
    colors: ["#c8152d", "#e8233f", "#a30f22"],
    angle: 180,
  });
  c.draw(
    "Bow",
    [...loop(1), ...loop(-1)],
    { colors: ["#ff5a6d", "#d9192f", "#a30f22"], angle: 180 },
    { shadow: { x: 0, y: 12, blur: 26, color: "#4d0b1666" } },
  );
  c.draw("Bow inside", [...inside(1), ...inside(-1)], {
    colors: ["#7a0716", "#b01024"],
    angle: 180,
  });
  c.draw(
    "Folds",
    ([1, -1] as const).flatMap((s) =>
      [
        [
          [30, -30],
          [150, -132],
        ],
        [
          [34, -8],
          [120, -34],
        ],
        [
          [40, 20],
          [150, 60],
        ],
      ].flatMap(([a, b]) =>
        stroke(
          bow(
            [620 + s * a![0]!, 1010 + a![1]!],
            [620 + s * b![0]!, 1010 + b![1]!],
            0.12 * s,
            10,
          ).map((l) => l.p),
          (t) => 7 * (1 - t),
        ),
      ),
    ),
    "#7a071680",
  );
  c.draw(
    "Knot",
    round(
      [
        [562, 966],
        [620, 952],
        [678, 966],
        [692, 1010],
        [678, 1056],
        [620, 1070],
        [562, 1056],
        [548, 1010],
      ],
      6,
    ),
    { colors: ["#ff6b7c", "#c8152d"], angle: 180 },
  );
});

// gold scissors about to cut
c.group("Scissors", () => {
  const at = { x: 1010, y: 1108, turn: -38, size: 1.05 };
  const lay = (i: Ink) => put(i, at);
  const blade = (s: 1 | -1) =>
    put(
      round(
        [
          [0, 0],
          [-20, -20],
          [-22, -120],
          [0, -300],
          [13, -120],
          [16, -20],
        ],
        9,
      ),
      { turn: s * 13 },
    );
  const arm = (s: 1 | -1) => [
    ...stroke(
      [
        [0, 0],
        [s * -18, 70],
        [s * -58, 138],
      ],
      24,
    ),
    ...ring(s * -76, 196, 66, 21),
  ];
  c.draw("Back blade", lay(blade(1)), { colors: ["#f7e3ae", "#b98a35"], angle: 90 });
  c.draw("Front blade", lay(blade(-1)), { colors: ["#fff4d0", "#d9a94e"], angle: 90 });
  c.draw("Handles", lay([...arm(1), ...arm(-1)]), GOLD, { fillRule: "nonzero" });
  c.draw("Screw", lay(oval(0, 4, 13)), "#7a5314");
});

const HINDI = "Tiro Devanagari Hindi";
c.write("Blessing", "॥ शुभ लाभ ॥", HINDI, 40, [620, 318, 500], "#8c4b12");
c.write("Title", "भव्य शुभारंभ", "Amita", 178, [620, 502, 1140], RED);
c.write("Shop", "आनंदी साड़ी भंडार", "Rozha One", 92, [620, 676, 1100], INK);
c.write("Line", "बनारसी, चंदेरी और कांजीवरम साड़ियाँ", HINDI, 46, [620, 760, 1060], "#8c4b12");
c.group("Date and time", () => {
  c.draw("Lines", "M160 1452H476M160 1548H476M764 1452H1080M764 1548H1080", null, {
    stroke: { color: "#c8942f", width: 2.4 },
  });
  c.write("Day", "गुरुवार", HINDI, 52, [318, 1517, 310], INK);
  c.write("Month", "अप्रैल", HINDI, 40, [620, 1446, 240], INK);
  c.write("Date", "२२", "Amita", 104, [620, 1550, 240], RED);
  c.write("Time", "सुबह १० बजे", HINDI, 52, [922, 1517, 310], INK);
});
c.write("Address", "दुकान ४, गांधी चौक, सीतापुर रोड, लखनऊ २२६०२०", HINDI, 44, [620, 1622, 1080], INK);
c.write("Phone", "संपर्क ९८७६५ ४३२१०", HINDI, 40, [620, 1682, 800], "#8c4b12");

export default c.ops;
