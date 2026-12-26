import { hole, type Ink, oval, poly, round, spin, times } from "@arture/assets/pen";
import { card } from "./card";
import { wheel } from "./ornament";

const [CREAM, GOLD, DEEP] = ["#fdf1d3", "#e8b75a", "#07251f"];
const LINE = { colors: ["#b27c2c", "#f7dc97", "#c8913b"], angle: 135 };
const c = card(1240, 1754, { colors: ["#0f4a3f", "#0a2f2a"], angle: 180 });

// eight pointed stars and the crosses between them, as cut in a stone screen
const star = (x: number, y: number, r: number) =>
  poly(...times(16, (i) => spin(i * 22.5, i % 2 ? r * 0.765 : r, x, y)));
const screen = times(15, (row) => times(11, (i) => [i * 124, row * 124] as const)).flat();
c.draw(
  "Stone screen",
  screen.flatMap(([x, y]) => star(x, y, 62)),
  null,
  { stroke: { color: "#e8b75a30", width: 2.5, align: "center" } },
);

// a circle with another one taken out of it, off to one side
function crescent(x: number, y: number, r: number, r2: number, off: number, turn: number) {
  const a = (r * r - r2 * r2 + off * off) / (2 * off);
  const wide = (Math.acos(a / r) * 180) / Math.PI;
  const [[ax, ay], [bx, by]] = [spin(turn + wide, r, x, y), spin(turn - wide, r, x, y)];
  return `M${ax} ${ay}A${r} ${r} 0 1 1 ${bx} ${by}A${r2} ${r2} 0 1 0 ${ax} ${ay}Z`;
}

// a pointed arch of four curves
const window = (m: number, top: number, sill: number) => {
  const [l, r] = [m, 1240 - m];
  const shoulder = top + (620 - m) * 0.92;
  return `M${l} ${sill}V${shoulder}C${l} ${shoulder - (620 - m) * 0.52} ${620 - (620 - m) * 0.42} ${top + 74} 620 ${top}C${620 + (620 - m) * 0.42} ${top + 74} ${r} ${shoulder - (620 - m) * 0.52} ${r} ${shoulder}V${sill}Z`;
};
c.group("Window", () => {
  c.draw("Outer frame", window(150, 128, 1164), "#0b3a32", {
    stroke: { color: LINE, width: 6, align: "center" },
  });
  c.draw(
    "Sky",
    window(198, 190, 1116),
    { colors: ["#10223f", "#2b4a78", "#e79b6b", "#ffd9a0"], at: [0, 0.42, 0.82, 1], angle: 180 },
    { stroke: { color: LINE, width: 14, align: "center" } },
  );
  c.draw(
    "Stars",
    times(34, (i) => {
      const [x, y] = [300 + ((i * 271) % 640), 330 + ((i * 157) % 400)];
      return oval(x, y, 1.8 + (i % 3));
    }).flat(),
    "#fff3cfcc",
  );
  c.draw("Moon", crescent(612, 470, 122, 104, 58, -34), "#fff0c4");
});

// the mosque against the evening
const dome = (x: number, y: number, r: number): Ink =>
  round(
    [
      [x - r * 0.92, y],
      [x - r * 1.04, y - r * 0.42],
      [x - r * 0.72, y - r * 0.98],
      [x - r * 0.2, y - r * 1.36],
      [x, y - r * 1.72],
      [x + r * 0.2, y - r * 1.36],
      [x + r * 0.72, y - r * 0.98],
      [x + r * 1.04, y - r * 0.42],
      [x + r * 0.92, y],
    ],
    6,
  );
const tall = (x: number, top: number, w: number): Ink => [
  ...poly([x - w / 2, 1108], [x - w * 0.42, top], [x + w * 0.42, top], [x + w / 2, 1108]),
  ...times(3, (i) =>
    poly(
      [x - w * 0.8, top + i * 104],
      [x + w * 0.8, top + i * 104],
      [x + w * 0.6, top + 16 + i * 104],
      [x - w * 0.6, top + 16 + i * 104],
    ),
  ).flat(),
  ...dome(x, top - 4, w * 0.52),
  ...poly([x - 2, top - w * 1.6], [x + 2, top - w * 1.6], [x + 2, top], [x - 2, top]),
];
const door = (x: number, w: number, h: number) =>
  hole(
    round(
      [
        [x - w / 2, 1108],
        [x - w / 2, 1108 - h * 0.6],
        [x - w * 0.3, 1108 - h * 0.86],
        [x, 1108 - h],
        [x + w * 0.3, 1108 - h * 0.86],
        [x + w / 2, 1108 - h * 0.6],
        [x + w / 2, 1108],
      ],
      9,
    ),
  );
c.group("Mosque", () => {
  c.draw(
    "Far domes",
    [
      ...dome(372, 1010, 62),
      ...dome(868, 1010, 62),
      ...poly([206, 1040], [1034, 1040], [1034, 1109], [206, 1109]),
    ],
    "#9a5f74",
  );
  c.draw(
    "Mosque",
    [
      ...dome(620, 938, 132),
      ...poly([617, 660], [623, 660], [623, 730], [617, 730]),
      ...dome(470, 976, 54),
      ...dome(770, 976, 54),
      ...poly([414, 934], [826, 934], [826, 1109], [414, 1109]),
      ...tall(330, 800, 38),
      ...tall(910, 800, 38),
    ],
    DEEP,
  );
  c.draw("Doors", [door(620, 92, 134), door(520, 54, 92), door(720, 54, 92)].flat(), "#ffcf87");
  c.draw(
    "Finials",
    [...oval(620, 690, 8), ...oval(620, 668, 5), ...oval(470, 878, 4), ...oval(770, 878, 4)],
    GOLD,
  );
});

function lantern(x: number, y: number, k: number) {
  const p = (dx: number, dy: number) => [x + dx * k, y + dy * k] as const;
  c.group("Lantern", () => {
    c.draw("Chain", `M${x} -4V${y - 150 * k}`, null, {
      stroke: { color: "#e8b75a", width: 3, dash: [9, 6] },
    });
    c.draw("Glass", poly(p(-34, -74), p(34, -74), p(62, 0), p(34, 74), p(-34, 74), p(-62, 0)), {
      colors: ["#fff2c2", "#f6a94a"],
      radial: true,
    });
    c.draw(
      "Frame",
      `M${p(-34, -74)}L${p(-62, 0)}L${p(-34, 74)}M${p(34, -74)}L${p(62, 0)}L${p(34, 74)}M${p(0, -74)}V${y + 74 * k}M${p(-62, 0)}L${p(62, 0)}`,
      null,
      { stroke: { color: "#7a4d16", width: 4 * k } },
    );
    c.draw(
      "Metal",
      [
        ...dome(x, y - 80 * k, 36 * k),
        ...poly(p(-46, -86), p(46, -86), p(38, -70), p(-38, -70)),
        ...poly(p(-38, 70), p(38, 70), p(46, 88), p(-46, 88)),
        ...poly(p(-20, 88), p(20, 88), p(0, 122)),
        ...oval(x, y + 130 * k, 8 * k),
        ...oval(x, y - 148 * k, 9 * k),
      ],
      LINE,
    );
  });
}
lantern(92, 392, 1);
lantern(1148, 330, 0.86);
c.draw(
  "Rosettes",
  [96, 1144].flatMap((x) => wheel(8, poly([0, 0], [-7, -20], [0, -40], [7, -20]), { x, y: 1226 })),
  GOLD,
);

const URDU = "Noto Nastaliq Urdu";
c.write("Title", "عید مبارک", URDU, 128, [620, 1356, 900], GOLD, { lineHeight: 2.4 });
c.write("Welcome", "عید کی دعوت پر آپ کا انتظار رہے گا", URDU, 40, [620, 1466, 1000], CREAM, {
  lineHeight: 2.2,
  weight: 400,
});
c.group("Date and time", () => {
  c.draw("Dividers", "M428 1496V1580M812 1496V1580", null, {
    stroke: { color: "#e8b75a80", width: 2.4 },
  });
  c.write("Day", "بدھ", URDU, 44, [980, 1548, 320], CREAM, { lineHeight: 2.2, weight: 400 });
  c.write("Date", "۱۰ مارچ", URDU, 50, [620, 1548, 360], GOLD, { lineHeight: 2.2 });
  c.write("Time", "رات ۸ بجے", URDU, 44, [260, 1548, 320], CREAM, { lineHeight: 2.2, weight: 400 });
});
c.write("Address", "۷، گلشن ولا، ٹولی چوکی، حیدرآباد ۵۰۰۰۰۸", URDU, 36, [620, 1660, 1040], CREAM, {
  lineHeight: 2.2,
  weight: 400,
});

export default c.ops;
