import { type Ink, oval, type Pt, poly, put, times } from "@arture/assets/pen";
import { card } from "./card";
import { beads, frill, hang, marigold, petal, wheel } from "./ornament";

const [CREAM, MAROON, GOLD] = ["#fff3d6", "#6d0f1d", "#f8c24a"];
const c = card(1240, 1754, { colors: ["#f39a24", "#ea6a16"], angle: 180 });
const at = { x: 620, y: 724 };

c.group("Sun", () => {
  c.draw("Beams", wheel(24, poly([0, 0], [-46, -1200], [46, -1200]), at), "#ffd36b40");
  c.draw("Outer frill", frill(40, 508, at.x, at.y), MAROON);
  c.draw("Petals", wheel(40, petal(96, 70, 0.6), { ...at, r: 424 }), GOLD);
  c.draw("Petal hearts", wheel(40, petal(58, 26, 0.6), { ...at, r: 430 }), "#d5451b");
  c.draw("Disc", oval(at.x, at.y, 430), {
    colors: ["#fffaf0", "#ffe9b8", "#fbc765"],
    at: [0, 0.6, 1],
    radial: true,
  });
  c.draw("Pearls", beads(64, 402, 6, at.x, at.y), "#d5451b");
});

// the ground the words stand on, its edge like a temple tower
c.group("Ground", () => {
  const edge = (y: number, r: number): Ink => [
    ...times(Math.round(1240 / (r * 2)), (i) => oval(r + i * r * 2, y, r)).flat(),
    ...poly([0, y], [1240, y], [1240, 1754], [0, 1754]),
  ];
  c.draw("Gold edge", edge(1210, 31), GOLD);
  c.draw("Maroon", edge(1228, 31), MAROON);
  c.draw("Pearls on the edge", times(20, (i) => oval(31 + i * 62, 1228, 7)).flat(), CREAM);
});

c.picture("Picture", "/templates/ganesh.webp", [250, 312, 740, 934]);

// flowers across the top, over mango leaves
const swags: [Pt, Pt, number][] = [
  [[-20, 10], [420, 10], 118],
  [[420, 10], [820, 10], 92],
  [[820, 10], [1260, 10], 118],
];
c.group("Garland", () => {
  const leaf = petal(120, 40, 0.8, 0.4);
  const tops = times(16, (i) => put(leaf, { x: 40 + i * 77.5, y: -14, turn: 180 }));
  c.draw("Mango leaves", tops.flat(), { colors: ["#2f6b2c", "#4f9a3b"], angle: 180 });
  c.draw(
    "Leaf ribs",
    times(16, (i) => poly([38 + i * 77.5, -10], [42 + i * 77.5, -10], [40 + i * 77.5, 92])).flat(),
    "#cfe39a",
  );
  const [deep, mid, light] = marigold(
    swags.flatMap(([a, b, drop]) => hang(a, b, drop, 33)),
    25,
  );
  c.draw("Marigolds", deep, "#c7400f");
  c.draw("Marigold petals", mid, "#f07c12");
  c.draw("Marigold hearts", light, "#ffc02e");
  const ends = [420, 820].flatMap((x) => times(7, (i): Pt => [x, 40 + i * 36]));
  const [a, b, d] = marigold(ends, 27);
  c.draw("Hanging marigolds", a, "#c98a08");
  c.draw("Hanging petals", b, "#fbb917");
  c.draw("Hanging hearts", d, "#ffe07a");
  const roses = marigold(
    [420, 820].map((x): Pt => [x, 300]),
    38,
  );
  c.draw("Roses", roses[0], "#a3122f");
  c.draw("Rose petals", roses[1], "#d8264a");
  c.draw("Rose hearts", roses[2], "#ff7c8f");
});

c.write("Title", "गणपती बाप्पा मोरया!", "Modak", 132, [620, 1376, 1120], CREAM);
c.write(
  "Welcome",
  "श्रींच्या आगमनानिमित्त आपणास सहकुटुंब निमंत्रण",
  "Tiro Devanagari Hindi",
  42,
  [620, 1452, 1080],
  GOLD,
);
c.group("Date and time", () => {
  c.draw("Dividers", "M428 1504V1604M812 1504V1604", null, {
    stroke: { color: "#f8c24a99", width: 2.4 },
  });
  c.write("Day", "शनिवार\n४ सप्टेंबर", "Tiro Devanagari Hindi", 42, [250, 1540, 340], CREAM);
  c.write(
    "Main time",
    "स्थापना\nसकाळी ९ वाजता",
    "Tiro Devanagari Hindi",
    42,
    [620, 1540, 370],
    CREAM,
  );
  c.write("Second time", "आरती\nसंध्याकाळी ७", "Tiro Devanagari Hindi", 42, [990, 1540, 340], CREAM);
});
c.write(
  "Address",
  "१८, साई निवास, प्रभात रोड, पुणे ४११००४",
  "Tiro Devanagari Hindi",
  42,
  [620, 1680, 1080],
  GOLD,
);

export default c.ops;
