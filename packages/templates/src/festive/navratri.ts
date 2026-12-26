import { type Ink, oval, poly, put, spin, times } from "@arture/assets/pen";
import { card } from "./card";
import { beads, frill, petal, wheel } from "./ornament";

const [CREAM, RED, NIGHT, SUN, PINK, GREEN] = [
  "#fff4dc",
  "#cf1b32",
  "#1a1440",
  "#ffc02e",
  "#e6317a",
  "#0c7a63",
];
const c = card(1240, 1754, { colors: ["#241a57", "#140f35"], angle: 180 });
const at = { x: 620, y: 664 };
const disc = (r: number) => oval(at.x, at.y, r);
// something small set round every mirror of a ring
const each = (n: number, r: number, ink: Ink, from = 0) =>
  times(n, (i) => {
    const [x, y] = spin(from + (360 / n) * i - 90, r, at.x, at.y);
    return put(ink, { x, y, turn: from + (360 / n) * i });
  }).flat();

// a turning garba skirt seen from above, its rings as they are sewn
c.group("Skirt", () => {
  c.draw("Hem", frill(52, 668, at.x, at.y, 1.2), SUN);
  c.draw("Red band", disc(664), RED);
  c.draw("Hem triangles", wheel(52, poly([-36, 0], [0, 62], [36, 0]), { ...at, r: 660 }), NIGHT);
  c.draw("Hem dots", beads(52, 612, 6, at.x, at.y, 3.46), CREAM);
  c.draw("Night band", disc(588), NIGHT);
  c.draw("Mirror petals", each(22, 528, wheel(10, petal(48, 26, 0.5), { x: 0, y: 0 })), PINK);
  c.draw("Mirror rims", each(22, 528, oval(0, 0, 29)), SUN);
  c.draw("Mirrors", each(22, 528, oval(0, 0, 22)), "#dff4fb");
  c.draw("Mirror glints", each(22, 528, poly([-15, 4], [4, -15], [12, -12], [-12, 12])), "#ffffff");
  c.draw("Diamonds", each(22, 528, poly([0, -26], [13, 0], [0, 26], [-13, 0]), 8.18), GREEN);
  c.draw("Pink band", disc(464), PINK);
  const knot = [...oval(0, -9, 4.4), ...oval(9, 0, 4.4), ...oval(0, 9, 4.4), ...oval(-9, 0, 4.4)];
  c.draw("Tied dots", [...each(60, 442, knot), ...each(54, 410, knot, 3.3)], CREAM);
  c.draw(
    "Tied hearts",
    [...each(60, 442, oval(0, 0, 3)), ...each(54, 410, oval(0, 0, 3), 3.3)],
    SUN,
  );
  c.draw("Green band", frill(48, 382, at.x, at.y), GREEN);
  c.draw("Petals", wheel(26, petal(98, 72, 0.6), { ...at, r: 280 }), SUN);
  c.draw("Petal hearts", wheel(26, petal(66, 38, 0.6), { ...at, r: 286 }), RED);
  c.draw("Middle edge", frill(34, 284, at.x, at.y), NIGHT);
  c.draw("Middle", disc(272), CREAM);
  c.draw("Middle dots", beads(48, 250, 5, at.x, at.y), RED);
});

// two dandiya sticks under the skirt
const stick = (turn: number, x: number): [Ink, Ink, Ink] => {
  const lay = (ink: Ink) => put(ink, { x, y: 1450, turn });
  const bands = times(9, (i) =>
    poly([-16, -236 + i * 54], [16, -250 + i * 54], [16, -228 + i * 54], [-16, -214 + i * 54]),
  );
  return [
    lay(poly([-16, -280], [16, -280], [16, 280], [-16, 280])),
    lay(bands.flat()),
    lay([...oval(0, -284, 24), ...oval(0, 284, 24)]),
  ];
};
c.group("Dandiya sticks", () => {
  for (const [turn, x, color] of [
    [28, 122, RED],
    [-28, 1118, GREEN],
  ] as const) {
    const [body, bands, ends] = stick(turn, x);
    c.draw("Stick", body, color);
    c.draw("Stick bands", bands, SUN);
    c.draw("Stick ends", ends, PINK);
  }
});

c.write("Title", "ગરબાની\nરાત", "Shrikhand", 118, [620, 652, 470], RED, { lineHeight: 1.06 });
c.write("Welcome", "નવરાત્રિના રંગે રમવા પધારો", "Rasa", 58, [620, 1440, 760], SUN, { weight: 600 });
c.write("Day", "શનિવાર, ૨ ઑક્ટોબર", "Rasa", 64, [620, 1526, 760], CREAM, { weight: 600 });
c.write("Time", "રાત્રે ૮:૩૦ થી ૧૨", "Rasa", 50, [620, 1592, 700], CREAM);
c.write(
  "Address",
  "ઉમિયા પાર્ટી પ્લોટ, સિંધુ ભવન રોડ, અમદાવાદ ૩૮૦૦૫૯",
  "Rasa",
  44,
  [620, 1672, 940],
  SUN,
);

export default c.ops;
