import { box, type Ink, oval, type Pt, poly, put, round, stroke, times } from "@arture/assets/pen";
import { card } from "./card";
import { hang, marigold, petal, wheel } from "./ornament";

const [WALL, INK, TEAL, DEEP, GOLD, CREAM] = [
  "#f7c9a4",
  "#5b1d10",
  "#1b7a78",
  "#0f5355",
  "#f3b63c",
  "#fff6e2",
];
const c = card(1240, 1754, { colors: ["#fbdcbf", WALL], angle: 180 });

// the front door of a new home
c.group("Door", () => {
  c.draw("Outer frame", box(262, 620, 716, 852), "#9c3b1c");
  c.draw(
    "Frame flowers",
    [
      ...times(16, (i) => wheel(6, petal(17, 12, 0.4), { x: 290, y: 672 + i * 52 })),
      ...times(16, (i) => wheel(6, petal(17, 12, 0.4), { x: 950, y: 672 + i * 52 })),
      ...times(12, (i) => wheel(6, petal(17, 12, 0.4), { x: 334 + i * 52, y: 648 })),
    ].flat(),
    GOLD,
  );
  c.draw("Inner frame", box(318, 676, 604, 796), "#6f2410");
  c.draw("Light inside", box(338, 696, 564, 776), {
    colors: ["#fff3c4", "#ffd274", "#f7a640"],
    angle: 180,
  });
  // both leaves stand open, so they are seen at an angle
  const leaf = (s: 1 | -1): Ink =>
    poly(
      ...(
        [
          [-282, 696],
          [-150, 742],
          [-150, 1428],
          [-282, 1472],
        ] as Pt[]
      ).map(([x, y]): Pt => [620 + s * x, y]),
    );
  c.draw("Left leaf", leaf(1), { colors: [TEAL, DEEP], angle: 90 });
  c.draw("Right leaf", leaf(-1), { colors: [DEEP, TEAL], angle: 90 });
  const panel = (s: 1 | -1, y: number, h: number): Ink =>
    poly(
      ...(
        [
          [-262, y],
          [-170, y + 26 - (y - 700) * 0.028],
          [-170, y + h - 14 - (y - 700) * 0.028],
          [-262, y + h],
        ] as Pt[]
      ).map(([x, py]): Pt => [620 + s * x, py]),
    );
  c.draw(
    "Panels",
    ([1, -1] as const).flatMap((s) => [740, 976, 1212].flatMap((y) => panel(s, y, 204))),
    "#0b4244",
  );
  c.draw(
    "Panel flowers",
    ([1, -1] as const).flatMap((s) =>
      [848, 1082, 1316].flatMap((y) => wheel(8, petal(30, 17, 0.6), { x: 620 - s * 216, y, r: 4 })),
    ),
    GOLD,
  );
  c.draw(
    "Rings",
    ([1, -1] as const).flatMap((s) => oval(620 - s * 160, 1090, 7, 11)),
    "#ffe3a0",
  );
});

c.group("Toran", () => {
  const leaf = petal(104, 38, 0.8, 0.4);
  c.draw(
    "Mango leaves",
    times(11, (i) => put(leaf, { x: 352 + i * 53.6, y: 690, turn: 180 })).flat(),
    { colors: ["#2b6a2d", "#58a043"], angle: 180 },
  );
  const swags = times(3, (i) =>
    hang([330 + i * 193.3, 690], [523.3 + i * 193.3, 690], 62, 24),
  ).flat();
  const sides = [312, 928].flatMap((x) => times(16, (i): Pt => [x, 700 + i * 27]));
  const [a, b, d] = marigold([...swags, ...sides], 19);
  c.draw("Marigolds", a, "#cf4d0c");
  c.draw("Marigold petals", b, "#f58a16");
  c.draw("Marigold hearts", d, "#ffc937");
});

c.group("Steps", () => {
  c.draw("Floor", box(0, 1472, 1240, 282), INK);
  c.draw("Step", poly([222, 1472], [1018, 1472], [1062, 1520], [178, 1520]), "#c65a2b");
  c.draw("Step front", box(178, 1520, 884, 26), "#96391a");
});

// a brass pot of water with mango leaves and a coconut, the first thing carried in
c.group("Kalash", () => {
  const BRASS = { colors: ["#8a4b12", "#eab046", "#fff0ba", "#d98d27", "#7a3d0e"], angle: 90 };
  c.draw("Glow", oval(620, 1180, 260), { colors: ["#fffbe4cc", "#fff3c400"], radial: true });
  c.draw(
    "Leaves",
    [-72, -44, -18, 18, 44, 72].flatMap((turn) =>
      put(petal(182, 64, 0.8), { x: 620 + turn * 0.7, y: 1192, turn }),
    ),
    { colors: ["#5aa544", "#23602a"], angle: 180 },
  );
  c.draw(
    "Coconut",
    round(
      [
        [620, 948],
        [574, 996],
        [536, 1070],
        [540, 1140],
        [584, 1184],
        [656, 1184],
        [700, 1140],
        [704, 1070],
        [666, 996],
      ],
      6,
    ),
    { colors: ["#6f3c16", "#a8672b", "#5a2d0f"], angle: 90 },
  );
  c.draw(
    "Coconut lines",
    [-44, -16, 16, 44].flatMap((dx) =>
      stroke(
        [
          [620 + dx * 0.2, 968],
          [620 + dx * 1.1, 1070],
          [620 + dx, 1168],
        ],
        3,
      ),
    ),
    "#4a240c",
  );
  c.draw(
    "Thread",
    round(
      [
        [540, 1120],
        [620, 1138],
        [700, 1120],
        [702, 1140],
        [620, 1160],
        [538, 1140],
      ],
      9,
    ),
    "#c8152d",
  );
  c.draw(
    "Pot",
    round(
      [
        [540, 1212],
        [492, 1262],
        [462, 1332],
        [480, 1412],
        [546, 1470],
        [620, 1482],
        [694, 1470],
        [760, 1412],
        [778, 1332],
        [748, 1262],
        [700, 1212],
      ],
      6,
    ),
    BRASS,
  );
  c.draw(
    "Neck",
    round(
      [
        [520, 1172],
        [620, 1162],
        [720, 1172],
        [728, 1190],
        [700, 1214],
        [620, 1222],
        [540, 1214],
        [512, 1190],
      ],
      7,
    ),
    BRASS,
  );
  c.draw(
    "Red band",
    "M466 1316C540 1352 700 1352 774 1316L777 1346C700 1384 540 1384 463 1346Z",
    "#c8152d",
  );
  c.draw("Mark", wheel(8, petal(30, 17, 0.6), { x: 620, y: 1424, r: 5 }), "#c8152d");
});
c.group("Footprints", () => {
  const foot = (x: number, y: number, s: 1 | -1): Ink => {
    const lay = (i: Ink) => put(i, { x, y, turn: s * 7, size: 0.62 });
    return [
      ...lay(
        round(
          [
            [-22, -40],
            [22, -44],
            [30, -8],
            [14, 40],
            [6, 76],
            [-14, 76],
            [-22, 36],
            [-32, -4],
          ].map(([a, b]): Pt => [a! * s, b!]),
          6,
        ),
      ),
      ...times(5, (i) =>
        lay(oval((-24 + i * 13) * s, -62 - Math.sin((i + 0.6) * 0.8) * 9, 8.4 - i * 0.9)),
      ).flat(),
    ];
  };
  c.draw("Lakshmi feet", [...foot(584, 1594, -1), ...foot(656, 1576, 1)], "#ffe0b0");
});

const HINDI = "Tiro Devanagari Hindi";
c.write("Blessing", "॥ श्री गणेशाय नमः ॥", HINDI, 38, [620, 98, 600], "#a03a18");
c.write("Title", "गृह प्रवेश", "Amita", 188, [620, 304, 1100], INK);
c.write("Welcome", "हमारे नए घर में आपका स्वागत है", HINDI, 50, [620, 432, 1040], "#a03a18");
c.group("Date and time", () => {
  c.write("Day", "रविवार, ९ मई", HINDI, 50, [390, 534, 420], INK);
  c.write("Time", "सुबह ८:३० बजे", HINDI, 50, [850, 534, 420], INK);
  c.draw("Divider", "M620 486V554", null, { stroke: { color: "#a03a1880", width: 2.4 } });
});
c.write("Address", "फ्लैट ७०१, हरि ओम रेजिडेंसी, वेसू, सूरत ३९५००७", HINDI, 44, [620, 1684, 1080], CREAM);

export default c.ops;
