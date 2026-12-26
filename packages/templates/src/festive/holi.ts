import { dice, type Ink, oval, round, spin, stroke, times } from "@arture/assets/pen";
import { card } from "./card";

const [INK, PINK, SUN, SKY, LEAF, ORANGE] = [
  "#35105a",
  "#ec1e79",
  "#ffc400",
  "#14a5dd",
  "#5bb53a",
  "#ff6a13",
];
const c = card(1240, 1754, "#fffdf8");

// wet colour thrown at a wall: a ragged pool, a few arms that thin out, and drops flung past them
function splat(x: number, y: number, r: number, seed: number): Ink {
  const d = dice(seed);
  const pool = times(26, (i) => spin((i * 360) / 26, r * d.from(0.56, 0.84), x, y));
  let turn = d.from(0, 90);
  const arms = times(9, () => {
    turn += d.from(18, 62);
    const long = r * d.from(0.95, 1.5);
    const fat = r * d.from(0.1, 0.24);
    const line = [
      spin(turn, r * 0.45, x, y),
      spin(turn + 2, long * 0.75, x, y),
      spin(turn, long, x, y),
    ];
    const far = [1.12, 1.24, 1.42].flatMap((k, i) => {
      const [px, py] = spin(turn + d.from(-3, 3), long * k, x, y);
      return oval(px, py, (fat * d.from(0.3, 0.5)) / (i + 1));
    });
    return [...stroke(line, (t) => fat * 2 * (1 - t) ** 1.5 + fat * 0.16), ...far];
  }).flat();
  const drops = times(12, () => {
    const [px, py] = spin(d.from(0, 360), r * d.from(1, 1.7), x, y);
    return oval(px, py, r * d.from(0.01, 0.045));
  }).flat();
  return [...round(pool, 6), ...arms, ...drops];
}
c.picture("Powder", "/templates/holi.webp", [-160, -60, 1560, 1040], { blend: "multiply" });
c.group("Splashes", () => {
  const more = { blend: "multiply" };
  c.draw("Pink splash", splat(250, 330, 250, 3), PINK, more);
  c.draw("Yellow splash", splat(880, 250, 270, 8), SUN, more);
  c.draw("Blue splash", splat(1010, 690, 210, 12), SKY, more);
  c.draw("Green splash", splat(290, 800, 170, 5), LEAF, more);
  c.draw("Orange splash", splat(600, 640, 260, 21), ORANGE, more);
  c.draw("Small pink splash", splat(1130, 1010, 90, 33), PINK, more);
  c.draw("Small blue splash", splat(90, 1090, 80, 41), SKY, more);
  c.draw("Corner splash", splat(1180, 1680, 150, 17), SUN, more);
  c.draw("Low splash", splat(60, 1700, 130, 28), PINK, more);
});

const HINDI = "Tiro Devanagari Hindi";
c.write("Title", "होली\nहै!", "Modak", 400, [620, 560, 1100], INK, { lineHeight: 0.94 });
c.write("Welcome", "रंग, गुजिया और ठंडाई के साथ", HINDI, 60, [620, 1226, 1080], INK);
c.group("Date and time", () => {
  c.write("Day", "सोमवार", HINDI, 52, [330, 1376, 320], INK);
  c.write("Month", "मार्च", HINDI, 44, [620, 1306, 240], INK);
  c.write("Date", "२२", "Modak", 150, [620, 1426, 260], PINK);
  c.write("Time", "सुबह १० बजे", HINDI, 52, [910, 1376, 320], INK);
});
c.write("Address", "क्लब हाउस लॉन, सेक्टर १५, नोएडा २०१३०१", HINDI, 48, [620, 1534, 1040], INK);
c.write("Note", "सफ़ेद कपड़े पहनकर आएँ, रंग हम देंगे", HINDI, 40, [620, 1606, 900], "#b3125c");

export default c.ops;
