import {
  bow,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  round,
  spin,
  stroke,
  times,
} from "@arture/assets/pen";
import { card } from "./card";
import { GOLD } from "./ornament";

const [CREAM, BRASS] = ["#fff3d2", "#f2bf4e"];
const c = card(1240, 1754, { colors: ["#07173f", "#0d2f66", "#0f5570"], angle: 180 });

c.group("Night sky", () => {
  c.draw("Moon glow", oval(620, 520, 520), { colors: ["#cfe8ff59", "#cfe8ff00"], radial: true });
  c.draw("Moon", oval(620, 520, 392), { colors: ["#fff8e2", "#ffe6ad"], radial: true });
  c.draw(
    "Stars",
    times(48, (i) => {
      const [x, y] = [(i * 419) % 1240, 40 + ((i * 263) % 1010)];
      return Math.hypot(x - 620, y - 520) < 430 ? [] : oval(x, y, 1.8 + (i % 4) * 0.9);
    }).flat(),
    "#ffe9b5",
  );
});

// one peacock feather: a spine, hundreds of barbs, and the eye
const spine = bow([388, 1196], [716, 236], -0.1, 60).map((l) => l.p);
const along = (t: number): Pt => spine[Math.min(60, Math.round(t * 60))]!;
const lean = (t: number) => {
  const [a, b] = [along(Math.max(0, t - 0.04)), along(Math.min(1, t + 0.04))];
  return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
};
const barbs = (n: number, from: number, to: number, long: (t: number) => number, w: number) =>
  times(n, (i) => {
    const t = from + ((to - from) * i) / n;
    const [x, y] = along(t);
    return ([-1, 1] as const).flatMap((s) => {
      const out = spin(lean(t) + s * (62 - t * 26), long(t) * (0.92 + ((i * 7) % 5) * 0.035), x, y);
      return stroke(
        bow([x, y], out, s * 0.16, 9).map((l) => l.p),
        (k) => w * (1 - k * 0.7),
      );
    });
  }).flat();
const full = (t: number) => 70 + 250 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) ** 1.6;
c.group("Peacock feather", () => {
  c.draw(
    "Dark barbs",
    barbs(74, 0.1, 0.98, (t) => full(t) * 1.04, 11),
    "#0c4a3c",
  );
  c.draw(
    "Green barbs",
    barbs(58, 0.14, 0.97, (t) => full(t) * 0.97, 8),
    "#1c8a58",
  );
  c.draw(
    "Gold barbs",
    barbs(40, 0.2, 0.96, (t) => full(t) * 0.88, 4.4),
    "#c9a83c",
  );
  c.draw(
    "Spine",
    stroke(spine, (t) => 13 * (1 - t * 0.6)),
    "#f6e3b0",
  );
  const [ex, ey] = along(0.8);
  const turn = lean(0.8) + 90;
  const eye = (w: number, h: number, up: number): Ink =>
    put(
      round(
        [
          [0, h * 0.62],
          [-w * 0.72, h * 0.3],
          [-w, -h * 0.14],
          [-w * 0.66, -h * 0.68],
          [0, -h],
          [w * 0.66, -h * 0.68],
          [w, -h * 0.14],
          [w * 0.72, h * 0.3],
        ],
        6,
      ),
      {
        x: ex + up * Math.sin((turn * Math.PI) / 180),
        y: ey - up * Math.cos((turn * Math.PI) / 180),
        turn,
      },
    );
  c.draw("Eye rim", eye(176, 208, 0), "#7fae2c");
  c.draw("Eye bronze", eye(150, 178, -4), { colors: ["#e0a02c", "#a8571b"], angle: 180 });
  c.draw("Eye green", eye(116, 136, -8), "#18a08a");
  c.draw("Eye blue", eye(92, 106, -12), { colors: ["#1fb6e0", "#1464c8"], angle: 180 });
  c.draw(
    "Eye heart",
    put(
      round(
        [
          [0, 66],
          [-52, 30],
          [-62, -22],
          [-34, -52],
          [0, -24],
          [34, -52],
          [62, -22],
          [52, 30],
        ],
        6,
      ),
      { x: ex, y: ey, turn },
    ),
    "#101a5c",
  );
});

// the flute lies across the stem
c.group("Flute", () => {
  const lay = (i: Ink) => put(i, { x: 610, y: 1086, turn: -9 });
  c.draw(
    "Tassel cords",
    [
      stroke(
        bow([1010, 1034], [1056, 1210], 0.12, 14).map((l) => l.p),
        5,
      ),
      stroke(
        bow([1010, 1034], [1000, 1226], -0.06, 14).map((l) => l.p),
        5,
      ),
    ].flat(),
    "#d9274e",
  );
  c.draw(
    "Tassels",
    [
      [1056, 1206],
      [1000, 1222],
    ].flatMap(([x, y]) => [
      ...oval(x!, y!, 13),
      ...poly([x! - 11, y! + 8], [x! + 11, y! + 8], [x! + 19, y! + 74], [x! - 19, y! + 74]),
    ]),
    "#f0466c",
  );
  c.draw("Bamboo", lay(poly([-560, -25], [560, -25], [560, 25], [-560, 25])), {
    colors: ["#ffdf97", "#d99a3b", "#8f5618"],
    angle: 180,
  });
  c.draw(
    "Bindings",
    lay(
      [-548, -470, -250, 330, 420, 540].flatMap((x) =>
        poly([x - 13, -28], [x + 13, -28], [x + 13, 28], [x - 13, 28]),
      ),
    ),
    "#b5163a",
  );
  c.draw(
    "Gold rings",
    lay(
      [-565, -531, -487, -453, -267, -233, 313, 347, 403, 437, 523, 557].flatMap((x) =>
        poly([x - 3, -29], [x + 3, -29], [x + 3, 29], [x - 3, 29]),
      ),
    ),
    BRASS,
  );
  c.draw(
    "Holes",
    lay([-390, -150, -70, 10, 90, 170, 250].flatMap((x) => oval(x, -4, 11, 9))),
    "#3d1f0a",
  );
});

const HINDI = "Tiro Devanagari Hindi";
c.write("Blessing", "श्री कृष्ण", "Amita", 60, [620, 1278, 800], BRASS);
c.write("Title", "जन्माष्टमी", "Amita", 176, [620, 1488, 1120], CREAM);
c.write("Date and time", "शनिवार, ४ सितंबर  ·  रात ११ बजे से", HINDI, 48, [620, 1592, 1080], BRASS);
c.write("Address", "राधा माधव मंदिर, गोविंद नगर, मथुरा २८१००१", HINDI, 44, [620, 1664, 1080], CREAM);
c.draw("Page border", "M40 40H1200V1714H40Z", null, { stroke: { color: GOLD, width: 3 } });

export default c.ops;
