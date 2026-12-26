import { type Ink, oval, poly, put, spin, times } from "@arture/assets/pen";
import { card } from "./card";
import { beads, GOLD, petal, wheel } from "./ornament";

const [CLOTH, INK, GREEN, ZARI] = ["#fbf5e6", "#5a1a12", "#1f5b37", "#c8942f"];
const c = card(1240, 1754, CLOTH);
const at = { x: 620, y: 1240 };

// the gold border of a kasavu cloth, woven in fine lines
c.group("Woven border", () => {
  c.draw("Gold band", poly([0, 0], [1240, 0], [1240, 66], [0, 66]), GOLD);
  c.draw(
    "Thin bands",
    [74, 88, 98].flatMap((y, i) =>
      poly([0, y], [1240, y], [1240, y + 7 - i * 2], [0, y + 7 - i * 2]),
    ),
    ZARI,
  );
  c.draw(
    "Woven points",
    times(31, (i) => poly([i * 40, 66], [i * 40 + 20, 14], [i * 40 + 40, 66])).flat(),
    "#8f5f1766",
  );
});

// a carpet of flowers: every ring is heaps of small petals of one kind
const heap = (from: number, to: number, size: number, turn = 0): Ink =>
  times(Math.round((to - from) / (size * 0.72)), (k) => {
    const r = from + (k + 0.5) * size * 0.72;
    const n = Math.round((Math.PI * 2 * r) / (size * 0.86));
    return times(n, (i) => {
      const a = (360 / n) * i + k * 41 + turn;
      const [x, y] = spin(a, r + ((i * 7 + k * 3) % 5) - 2, at.x, at.y);
      return put(petal(size * 1.2, size * 0.8, 0.35), { x, y, turn: a * 3 + i * 53 });
    }).flat();
  }).flat();
const disc = (r: number) => oval(at.x, at.y, r);
c.group("Flower carpet", () => {
  c.draw("Green rim", disc(612), GREEN);
  c.draw("Green leaves", heap(556, 610, 25), "#3d8b4f");
  c.draw("Leaves round the rim", wheel(56, petal(66, 32, 0.8), { ...at, r: 598 }), GREEN);
  c.draw("White ring", disc(556), "#e8dfc8");
  c.draw("Jasmine", heap(500, 552, 21), "#ffffff");
  c.draw("Red ring", disc(500), "#8f1020");
  c.draw("Hibiscus petals", heap(420, 498, 25, 9), "#d3203a");
  c.draw("Gold points", wheel(12, petal(236, 216, 0.5), { ...at, r: 252 }), "#c67708");
  c.draw("Marigold points", wheel(12, petal(224, 196, 0.5), { ...at, r: 256 }), "#f39a17");
  c.draw("Yellow points", wheel(12, petal(172, 130, 0.5), { ...at, r: 262 }), "#ffcf3b");
  c.draw("Violet points", wheel(12, petal(104, 58, 0.5), { ...at, r: 268 }), "#6f2a83");
  c.draw("Pink ring", disc(268), "#b3265f");
  c.draw("Rose petals", heap(196, 266, 22, 5), "#f06a9b");
  c.draw("White band", disc(196), "#efe6cf");
  c.draw("Jasmine band", heap(160, 194, 17), "#ffffff");
  c.draw("Orange heart", disc(158), "#b8480a");
  c.draw("Marigold heart", heap(60, 156, 21, 3), "#f58a1c");
  c.draw("Middle", disc(62), "#ffcf3b");
  c.draw("Middle petals", wheel(10, petal(58, 34, 0.5), { ...at, r: 4 }), INK);
  c.draw("Middle dots", beads(10, 50, 5, at.x, at.y, 18), INK);
});

const TEXT = "Manjari";
c.write("Title", "ഓണാശംസകൾ", "Arima", 126, [620, 262, 1120], INK);
c.write("Welcome", "ഓണസദ്യയ്ക്ക് കുടുംബസമേതം ക്ഷണിക്കുന്നു", TEXT, 46, [620, 352, 1080], GREEN);
c.group("Date and time", () => {
  c.draw("Dividers", "M428 404V492M812 404V492", null, {
    stroke: { color: "#c8942f", width: 2.4 },
  });
  c.write("Day", "തിരുവോണം", TEXT, 46, [250, 462, 340], INK);
  c.write("Date", "സെപ്റ്റംബർ 12", TEXT, 46, [620, 462, 360], INK);
  c.write("Time", "ഉച്ചയ്ക്ക് 12.30", TEXT, 46, [990, 462, 340], INK);
});
c.write("Address", "പുഴയോരം, ഫോർട്ട് റോഡ്, കൊച്ചി 682001", TEXT, 42, [620, 562, 1060], INK);

export default c.ops;
