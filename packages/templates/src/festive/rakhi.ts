import { type Ink, oval, type Pt, put, times } from "@arture/assets/pen";
import { card } from "./card";
import { beads, frill, petal, wheel } from "./ornament";

const [INK, RED, GOLD, CREAM, PINK] = ["#123f3a", "#c81e3a", "#eab13f", "#fff6e2", "#f28a9b"];
const c = card(1240, 1754, "#cfe5d3");
const at = { x: 620, y: 610 };

// small flowers block printed over the whole cloth
const print = wheel(5, petal(20, 15, 0.3), { x: 0, y: 0 });
const stem = petal(26, 8, 0.8);
const cells = times(42, (i): Pt => {
  const row = Math.floor(i / 7);
  return [70 + (i % 7) * 184 + (row % 2) * 92 - 46, 70 + row * 204];
});
c.group("Block print", () => {
  c.draw(
    "Flowers",
    cells.flatMap(([x, y]) => put(print, { x, y })),
    "#a9cfb4",
  );
  c.draw(
    "Leaves",
    cells.flatMap(([x, y]) => [
      ...put(stem, { x, y: y + 44, turn: 34 }),
      ...put(stem, { x, y: y + 44, turn: -34 }),
    ]),
    "#b7d8c0",
  );
});

// a twisted cord along a wave, one strand lying over the other
const cord = (y: number, high: number, r: number, from: number, to: number) => {
  const strands: [Ink, Ink] = [[], []];
  times(Math.round((to - from) / (r * 0.92)), (i) => {
    const x = from + i * r * 0.92;
    const a = (x / 1240) * Math.PI * 2;
    const slope = (Math.atan2(high * Math.cos(a) * Math.PI * 2, 1240) * 180) / Math.PI;
    strands[(i % 2) as 0 | 1].push(
      ...put(oval(0, 0, r, r * 0.52), { x, y: y + high * Math.sin(a), turn: slope + 48 }),
    );
  });
  return strands;
};
c.group("Thread", () => {
  const [a, b] = cord(610, 58, 30, -40, 1290);
  c.draw("Red strand", a, RED);
  c.draw("Gold strand", b, GOLD);
  const beadsAt = [96, 190, 1050, 1144];
  const y = (x: number) => 610 + 58 * Math.sin((x / 1240) * Math.PI * 2);
  c.draw(
    "Large beads",
    beadsAt.flatMap((x) => oval(x, y(x), 38)),
    INK,
  );
  c.draw(
    "Bead caps",
    beadsAt.flatMap((x) => [...oval(x - 35, y(x), 9, 25), ...oval(x + 35, y(x), 9, 25)]),
    GOLD,
  );
  c.draw(
    "Bead flowers",
    beadsAt.flatMap((x) => wheel(6, petal(22, 14, 0.4), { x, y: y(x) })),
    PINK,
  );
});

c.group("Rakhi", () => {
  c.draw("Silk fringe", wheel(96, petal(120, 17, 0.2, 0.7), { ...at, r: 292 }), RED);
  c.draw("Silk lights", wheel(48, petal(104, 8, 0.2, 0.7), { ...at, r: 292, from: 1.9 }), PINK);
  c.draw("Gold lace", frill(52, 326, at.x, at.y), GOLD);
  c.draw("Lace holes", beads(52, 326, 9, at.x, at.y), RED);
  c.draw("Green disc", oval(at.x, at.y, 304), INK);
  c.draw("Outer petals", wheel(20, petal(116, 84, 0.6), { ...at, r: 180 }), CREAM);
  c.draw("Outer hearts", wheel(20, petal(84, 48, 0.6), { ...at, r: 186 }), RED);
  c.draw("Outer seeds", wheel(20, petal(44, 16, 0.5), { ...at, r: 192 }), GOLD);
  c.draw("Pearls", beads(20, 284, 10, at.x, at.y, 9), CREAM);
  c.draw("Pink ring", frill(28, 184, at.x, at.y), PINK);
  c.draw("Gold ring", oval(at.x, at.y, 166), GOLD);
  c.draw("Red heart", oval(at.x, at.y, 154), RED);
  c.draw("Lotus outside", wheel(12, petal(132, 72, 0.7), { ...at, r: 6 }), PINK);
  c.draw("Lotus inside", wheel(12, petal(94, 50, 0.7), { ...at, r: 4, from: 15 }), CREAM);
  c.draw("Stone rim", oval(at.x, at.y, 44), GOLD);
  c.draw("Stone", oval(at.x, at.y, 34), { colors: ["#53c3a5", INK], radial: true });
  c.draw("Stone glint", oval(608, 596, 9, 6), "#ffffffcc");
});

const HINDI = "Tiro Devanagari Hindi";
c.write("Title", "रक्षा बंधन", "Rozha One", 206, [620, 1258, 1120], RED);
c.write("Welcome", "एक धागा, जीवन भर का साथ", HINDI, 54, [620, 1352, 1000], INK);
c.group("Date and time", () => {
  c.draw("Lines", "M170 1424H484M170 1522H484M756 1424H1070M756 1522H1070", null, {
    stroke: { color: "#123f3a73", width: 2.4 },
  });
  c.write("Day", "मंगलवार", HINDI, 52, [327, 1490, 310], INK);
  c.write("Month", "अगस्त", HINDI, 42, [620, 1420, 240], INK);
  c.write("Date", "१७", "Amita", 104, [620, 1526, 240], RED);
  c.write("Time", "सुबह ११ बजे", HINDI, 52, [913, 1490, 310], INK);
});
c.write("Address", "५, तुलसी विहार, अरेरा कॉलोनी, भोपाल ४६२०१६", HINDI, 44, [620, 1628, 1060], INK);

export default c.ops;
