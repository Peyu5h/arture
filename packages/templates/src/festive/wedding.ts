import { oval, type Pt, poly, times } from "@arture/assets/pen";
import { card } from "./card";
import { lotus, pads } from "./lotus";
import { arch, beads, GOLD, hang, marigold, petal, wheel } from "./ornament";

const [WINE, ROSE, BLUSH, CREAM, INK] = ["#5b0f2b", "#a63a55", "#e9a79d", "#fff6e9", "#6a1430"];
const c = card(1240, 1754, { colors: ["#430a20", "#6d1535"], angle: 180 });

// one palace gate behind another, each lighter and further away
const gates = [
  [36, 1204, 330, 96, WINE, 58],
  [96, 1144, 380, 168, "#7d2340", 54],
  [156, 1084, 430, 238, ROSE, 50],
  [212, 1028, 480, 306, BLUSH, 46],
] as const;
c.group("Palace gates", () => {
  for (const [i, [l, r, spring, top, tone, peak]] of gates.entries())
    c.draw(`Gate ${i + 1}`, arch(l, r, spring, top, 1754, peak), tone, {
      stroke: { color: GOLD, width: i ? 3 : 5 },
      shadow: { x: 0, y: 10, blur: 34, color: "#2a051499" },
    });
  c.draw(
    "Doorway",
    arch(264, 976, 528, 372, 1754, 42),
    { colors: ["#fffaf1", "#fdeed9"], angle: 180 },
    { stroke: { color: GOLD, width: 5 } },
  );
});

// jasmine and roses hanging in the gate
c.group("Flower strings", () => {
  const strings: [number, number][] = [
    [66, 820],
    [126, 610],
    [184, 460],
    [1056, 460],
    [1114, 610],
    [1174, 820],
  ];
  const jasmine = strings.flatMap(([x, end]) =>
    times(Math.floor((end + 20) / 23), (i): Pt => [x, i * 23]),
  );
  c.draw(
    "Jasmine",
    jasmine.flatMap(([x, y], i) => oval(x + (i % 2 ? 5 : -5), y, 11)),
    "#fffaf0",
  );
  c.draw(
    "Jasmine shade",
    jasmine.flatMap(([x, y], i) => oval(x + (i % 2 ? 7 : -3), y + 3, 4)),
    "#e6cfae",
  );
  const roses = strings.flatMap(([x, end]) =>
    [end + 14, Math.round(end * 0.52)].map((y): Pt => [x, y]),
  );
  const [deep, mid, light] = marigold(roses, 25);
  c.draw("Marigolds", deep, "#d2600f");
  c.draw("Marigold petals", mid, "#f59a1b");
  c.draw("Marigold hearts", light, "#ffcf4a");
  c.draw(
    "Bell drops",
    strings.flatMap(([x, end]) => [
      ...oval(x, end + 58, 9),
      ...poly([x - 2, end + 34], [x + 2, end + 34], [x + 2, end + 54], [x - 2, end + 54]),
    ]),
    "#f0d488",
  );
});
c.group("Garland", () => {
  const [a, b, d] = marigold(
    [...hang([-10, 6], [620, 6], 96, 34), ...hang([620, 6], [1250, 6], 96, 34)],
    25,
  );
  c.draw("Marigolds", a, "#d2600f");
  c.draw("Marigold petals", b, "#f59a1b");
  c.draw("Marigold hearts", d, "#ffcf4a");
});

const HINDI = "Tiro Devanagari Hindi";
c.group("Rosette", () => {
  c.draw("Petals", wheel(16, petal(30, 16, 0.6), { x: 620, y: 470, r: 18 }), "#c08f35");
  c.draw("Pearls", beads(16, 58, 3.4, 620, 470, 11.25), "#c08f35");
});
c.write("Blessing", "॥ श्री गणेशाय नमः ॥", HINDI, 34, [620, 588, 560], "#74490f");
c.write("Title", "शुभ विवाह", "Amita", 124, [620, 740, 660], INK);
c.write("First name", "आरव", "Amita", 84, [620, 878, 600], "#a62646");
c.write("And", "एवं", HINDI, 40, [620, 936, 200], "#8f5f17");
c.write("Second name", "अनन्या", "Amita", 84, [620, 1030, 600], "#a62646");
c.group("Date and time", () => {
  c.draw("Lines", "M306 1132H500M306 1212H500M740 1132H934M740 1212H934", null, {
    stroke: { color: "#c08f35", width: 2.2 },
  });
  c.write("Day", "रविवार", HINDI, 40, [403, 1185, 190], INK);
  c.write("Month", "दिसंबर", HINDI, 34, [620, 1124, 220], INK);
  c.write("Date", "१२", "Amita", 88, [620, 1216, 220], "#a62646");
  c.write("Time", "शाम ७ बजे", HINDI, 40, [837, 1185, 190], INK);
});
c.write(
  "Address",
  "सिटी पैलेस लॉन, झील किनारा\nउदयपुर, राजस्थान ३१३००१",
  HINDI,
  38,
  [620, 1294, 660],
  INK,
  { lineHeight: 1.45 },
);

c.write("Hosts", "स्वागत में: शर्मा एवं मेहता परिवार", HINDI, 34, [620, 1442, 660], "#8f5f17");

c.group("Lotus pond", () => {
  c.draw("Water", poly([0, 1560], [1240, 1560], [1240, 1754], [0, 1754]), {
    colors: ["#3f7d7c", "#174648"],
    angle: 180,
  });
  c.draw(
    "Ripples",
    times(14, (i) =>
      oval(((i * 331) % 1240) + 10, 1588 + ((i * 47) % 150), 70 + (i % 4) * 26, 2.4),
    ).flat(),
    "#ffffff40",
  );
  pads(
    c,
    [
      [180, 1640, 170],
      [470, 1690, 130],
      [800, 1684, 140],
      [1090, 1634, 170],
    ],
    "#2f6b46",
    "#4c8a58",
  );
  const PINK = ["#d9627f", "#e98a9d", "#f6b3ba", "#fbd3d3"];
  lotus(c, 180, 1628, 1.28, PINK);
  lotus(c, 1078, 1622, 1.28, PINK);
  lotus(c, 470, 1684, 0.8, ["#f0c9b6", "#f8ddd0", "#fdeee4", CREAM]);
  lotus(c, 796, 1676, 0.86, ["#f0c9b6", "#f8ddd0", "#fdeee4", CREAM]);
});

export default c.ops;
