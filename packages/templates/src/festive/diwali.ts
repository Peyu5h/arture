import { type Ink, oval, poly, round, times } from "@arture/assets/pen";
import { card } from "./card";
import { beads, frill, petal, wheel } from "./ornament";

const [IVORY, GOLD, NIGHT] = ["#fff1d0", "#f5b83d", "#2a0d3a"];
const c = card(1240, 1754, { colors: ["#1a0b33", "#3b0f45", "#5a1640"], angle: 180 });
const at = { x: 620, y: 1716 };
const disc = (r: number) => oval(at.x, at.y, r);

// four fine points, as light catches them
const spark = (x: number, y: number, r: number): Ink =>
  wheel(4, petal(r, r * 0.28, 0.9, 0.3), { x, y });
c.draw(
  "Stars",
  [
    ...[
      [92, 640, 20],
      [1150, 596, 26],
      [186, 850, 13],
      [1064, 838, 15],
      [70, 108, 14],
      [1176, 90, 16],
      [350, 96, 11],
      [900, 118, 13],
    ].flatMap(([x, y, r]) => spark(x!, y!, r!)),
    ...times(26, (i) => {
      const [x, y] = [(i * 397) % 1240, 60 + ((i * 211) % 900)];
      return x > 230 && x < 1010 ? [] : oval(x, y, 2 + (i % 3));
    }).flat(),
  ],
  "#f7cf7a",
);

c.group("Rangoli", () => {
  c.draw("Outer petals", wheel(44, petal(118, 86, 0.75), { ...at, r: 636 }), "#e0457b");
  c.draw("Outer tips", beads(44, 770, 8, at.x, at.y), GOLD);
  c.draw("Gap petals", wheel(44, petal(84, 52, 0.7), { ...at, r: 640, from: 4.1 }), "#f7a13b");
  c.draw("Plum ring", frill(44, 640, at.x, at.y), NIGHT);
  c.draw("Marigold leaves", wheel(28, petal(196, 118, 0.7), { ...at, r: 436 }), "#f08a24");
  c.draw("Leaf hearts", wheel(28, petal(142, 66, 0.7), { ...at, r: 446 }), "#ffd15c");
  c.draw("Leaf veins", wheel(28, petal(92, 18, 0.8), { ...at, r: 452 }), "#c8421f");
  c.draw("Rose ring", frill(60, 440, at.x, at.y), "#b01e5b");
  c.draw("Pearls", beads(60, 418, 7, at.x, at.y, 3), IVORY);
  c.draw("Teal field", disc(394), "#0f6f74");
  c.draw("Pink petals", wheel(20, petal(132, 98, 0.55), { ...at, r: 256 }), "#f2799b");
  c.draw("Petal lights", wheel(20, petal(92, 48, 0.6), { ...at, r: 262 }), "#ffe0dc");
  c.draw("Teal drops", wheel(20, petal(52, 26, 0.4), { ...at, r: 330, from: 9 }), "#8fe0cf");
  c.draw("Plum heart", frill(36, 264, at.x, at.y), NIGHT);
});

// the lamp: flame, bowl, foot
const flame = (w: number, h: number, y: number): Ink =>
  round(
    [
      [620, y],
      [620 - w * 0.36, y - h * 0.09],
      [620 - w * 0.5, y - h * 0.3],
      [620 - w * 0.3, y - h * 0.6],
      [620 - w * 0.03, y - h * 0.86],
      [620 + w * 0.05, y - h],
      [620 + w * 0.13, y - h * 0.8],
      [620 + w * 0.4, y - h * 0.52],
      [620 + w * 0.5, y - h * 0.27],
      [620 + w * 0.34, y - h * 0.08],
    ],
    6,
  );
const BRASS = { colors: ["#8a4b12", "#e9a93a", "#ffe49a", "#d98d27", "#7a3d0e"], angle: 90 };
c.group("Lamp", () => {
  c.draw(
    "Light",
    oval(620, 1330, 300),
    { colors: ["#ffd98acc", "#ffb34a55", "#ffb34a00"], at: [0, 0.4, 1], radial: true },
    { blend: "screen" },
  );
  c.draw("Flame", flame(150, 300, 1462), { colors: ["#ffb52e", "#ff6a1c"], angle: 0 });
  c.draw("Flame light", flame(98, 214, 1456), { colors: ["#ffe27a", "#ffb02e"], angle: 0 });
  c.draw("Flame heart", flame(50, 118, 1450), "#fffbe6");
  c.draw("Wick", poly([612, 1440], [628, 1440], [632, 1480], [608, 1480]), "#5b2310");
  c.draw(
    "Foot",
    round([
      [540, 1640],
      [580, 1650],
      [660, 1650],
      [700, 1640],
      [742, 1700],
      [760, 1754],
      [480, 1754],
      [498, 1700],
    ]),
    BRASS,
  );
  c.draw(
    "Bowl",
    "M356 1474C372 1580 470 1668 620 1668C770 1668 868 1580 884 1474C800 1512 440 1512 356 1474Z",
    BRASS,
  );
  c.draw("Oil", oval(620, 1474, 252, 26), { colors: ["#7a3208", "#c8741a"], angle: 90 });
  c.draw(
    "Rim",
    "M344 1470C344 1436 896 1436 896 1470C896 1512 344 1512 344 1470ZM372 1470C372 1494 868 1494 868 1470C868 1450 372 1450 372 1470Z",
    { colors: ["#b8701f", "#ffe9ab", "#c8842a"], angle: 90 },
    { fillRule: "evenodd" },
  );
  c.draw("Engraved line", "M410 1560C452 1606 520 1632 620 1632S788 1606 830 1560", null, {
    stroke: { color: "#7a3d0e8c", width: 4 },
  });
  c.draw(
    "Bowl pearls",
    times(11, (i) => oval(620 + (i - 5) * 45, 1534 - (i - 5) ** 2 * 0.9, 6)).flat(),
    IVORY,
  );
});

// paper lanterns either side of the words
function lantern(x: number, y: number, k: number, [dark, mid, light, tail]: string[]) {
  const p = (dx: number, dy: number) => [x + dx * k, y + dy * k] as const;
  c.group("Paper lantern", () => {
    c.draw("String", `M${x} -4V${y - 118 * k}`, null, { stroke: { color: "#f7cf7a", width: 3 } });
    const strips = times(7, (i) => {
      const s = (i - 3) * 24;
      const len = 150 - Math.abs(i - 3) * 16;
      return poly(
        p(s - 9, 88),
        p(s + 9, 88),
        p(s + 9, 88 + len),
        p(s, 74 + len),
        p(s - 9, 88 + len),
      );
    });
    c.draw("Tails", strips.filter((_, i) => i % 2 === 0).flat(), tail!);
    c.draw("Tails between", strips.filter((_, i) => i % 2 === 1).flat(), light!);
    c.draw("Left side", poly(p(-50, -92), p(-112, 0), p(-50, 92), p(-50, 0)), dark!);
    c.draw("Right side", poly(p(50, -92), p(112, 0), p(50, 92), p(50, 0)), dark!);
    c.draw("Front", poly(p(-50, -92), p(50, -92), p(50, 92), p(-50, 92)), mid!);
    c.draw("Front star", wheel(8, petal(46 * k, 25 * k, 0.6), { x, y }), light!);
    c.draw("Star heart", oval(x, y, 12 * k), dark!);
    c.draw(
      "Bands",
      [
        ...poly(p(-62, -112), p(62, -112), p(50, -86), p(-50, -86)),
        ...poly(p(-50, 84), p(50, 84), p(62, 102), p(-62, 102)),
      ],
      GOLD,
    );
  });
}
lantern(134, 330, 0.92, ["#b3265f", "#ec5a86", "#ffd7a6", "#f7a13b"]);
lantern(1106, 262, 0.78, ["#0b5b63", "#17919a", "#ffe6a8", "#f2799b"]);

const HINDI = "Tiro Devanagari Hindi";
c.write("Blessing", "॥ शुभ लाभ ॥", HINDI, 36, [620, 150, 500], GOLD);
c.write("Title", "शुभ\nदीपावली", "Amita", 172, [620, 322, 800], IVORY, { lineHeight: 1.12 });
c.write("Welcome", "दीपों की रोशनी में हमारे घर पधारें", HINDI, 46, [620, 622, 800], "#f9c9b6");
c.group("Date and time", () => {
  c.draw("Lines", "M236 696H516M236 790H516M724 696H1004M724 790H1004", null, {
    stroke: { color: "#f5b83d99", width: 2.4 },
  });
  c.write("Day", "शुक्रवार", HINDI, 50, [376, 758, 280], IVORY);
  c.write("Month", "अक्टूबर", HINDI, 40, [620, 690, 220], IVORY);
  c.write("Date", "२९", "Amita", 98, [620, 796, 220], GOLD);
  c.write("Time", "शाम ७ बजे", HINDI, 50, [864, 758, 280], IVORY);
});
c.write(
  "Address",
  "बी-४२, लेक व्यू अपार्टमेंट, फतेह सागर, उदयपुर ३१३००१",
  HINDI,
  40,
  [620, 876, 1000],
  IVORY,
);

export default c.ops;
