import { bloom, leaf, wheel } from "@arture/assets/festive";
import {
  box,
  dice,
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
import { card } from "../festive/card";

// a rangoli built up from rings of card, each with its own shadow
export function paperRangoli() {
  const c = card(1080, 1350, "#2b1055");
  const ring = (n: number, r: number, len: number, w: number, from = 0): Ink => [
    ...oval(540, 560, r + 6),
    ...wheel(n, leaf(len, w, 0.35, 0.5), { x: 540, y: 560, r: r - 10, from }),
  ];
  const shadow = { x: 0, y: 12, blur: 20, color: "#12042ab3" };
  const rings: [Ink, string][] = [
    [ring(24, 400, 190, 130), "#4a1d80"],
    [ring(24, 340, 176, 110, 7.5), "#7a2597"],
    [ring(20, 290, 160, 110), "#b32a8f"],
    [ring(20, 236, 150, 92, 9), "#e0366f"],
    [ring(16, 186, 136, 90), "#f4623a"],
    [ring(16, 132, 120, 66, 11.25), "#ff9a2e"],
    [ring(12, 84, 100, 60), "#ffc93c"],
  ];
  for (const [ink, fill] of rings) c.draw("Ring of petals", ink, fill, { shadow });
  c.draw("Middle", bloom(540, 560, 84, 12, 0.1), "#fff3cf", { shadow });
  c.draw("Flame", put(leaf(96, 46, 0.9), { x: 540, y: 604 }), "#ff7a1a");
  c.draw("Band", "M0 1090H1080V1350H0Z", "#1e0a40", {
    shadow: { x: 0, y: -14, blur: 30, color: "#0a021ab3" },
  });
  c.write("Title", "Happy Diwali", "DM Serif Display", 136, [540, 1220, 1000], "#ffd873");
  c.write("Hindi", "आपके घर सदा उजाला रहे", "Tiro Devanagari Hindi", 44, [540, 1296, 900], "#f6c6dd");
  return c.ops;
}

// the two figures cut out of three sheets of card
export function fifteen() {
  const c = card(1080, 1350, "#f6f1e6");
  c.surface("paper", 0.5);
  const sheet = (y: number, seed: number): Ink => {
    const r = dice(seed);
    const top = times(13, (i): Pt => [i * 90, y + r.from(-26, 26)]);
    return poly(...top, [1080, 1350], [0, 1350]);
  };
  const shadow = { x: 0, y: -8, blur: 22, color: "#2a1c0859" };
  c.draw("Saffron card", sheet(150, 3), "#ec6608", { shadow });
  c.write("Figures", "15", "Anton", 920, [540, 960, 1080], "#fffaf0", {
    lineHeight: 1,
    shadow: { x: 0, y: 16, blur: 30, color: "#5a2a0073" },
  });
  c.draw("White card", sheet(820, 5), "#fffaf0", { shadow });
  c.draw("Green card", sheet(1010, 8), "#0f7a34", { shadow });
  c.write("Month", "AUGUST", "Anton", 150, [540, 985, 1000], "#122c7c", {
    spacing: 22,
    lineHeight: 1,
  });
  c.write("Hindi", "स्वतंत्रता दिवस\nकी शुभकामनाएँ", "Baloo 2", 80, [540, 1136, 980], "#fffaf0", {
    lineHeight: 1.08,
  });
  c.write("From", "From the families of Ashok Nagar", "Outfit", 29, [540, 1298, 900], "#ffffff");
  return c.ops;
}

// colour left to run: soft clouds, film grain, a word in the corner
export function haze() {
  const c = card(1080, 1350, "#ffb38a");
  const clouds: [x: number, y: number, r: number, c: string][] = [
    [160, 180, 420, "#ff4f9a"],
    [900, 260, 460, "#7b5cff"],
    [1000, 820, 420, "#18c1c9"],
    [420, 700, 380, "#ffd33d"],
    [120, 1120, 460, "#ff5a3c"],
    [780, 1260, 420, "#ff3d86"],
  ];
  for (const [x, y, r, fill] of clouds)
    c.draw("Colour", oval(x, y, r), { colors: [fill, `${fill}00`], radial: true });
  c.surface("grain", 0.9);
  c.write("Title", "holi", "Instrument Serif", 520, [40, 1180, 1000], "#fff9f0", {
    align: "left",
    italic: true,
    lineHeight: 1,
  });
  c.write("Hindi", "रंगों में कोई पराया नहीं", "Tiro Devanagari Hindi", 48, [62, 1270, 900], "#fff9f0", {
    align: "left",
  });
  return c.ops;
}

// a picture cut in lino: two inks and every gouge showing
export function lino() {
  const c = card(1080, 1350, "#f1e6cf");
  const r = dice(17);
  c.draw("Red block", poly([48, 52], [1034, 44], [1030, 1000], [52, 1008]), "#c5281c");
  c.draw(
    "Cuts in the sky",
    times(150, () => {
      const [deg, far] = [r.from(-176, -4), r.from(470, 780)];
      const [x, y] = spin(deg, far, 540, 860);
      return x < 90 || x > 990 || y < 90
        ? []
        : put(leaf(r.from(36, 92), r.from(5, 11), 0.9), { x, y, turn: deg + 90 });
    }).flat(),
    "#f1e6cf",
  );
  const head = (x: number, y: number, s: number): Ink =>
    put(
      [
        ...round(
          [
            [-50, -40],
            [-46, 40],
            [0, 74],
            [46, 40],
            [50, -40],
            [0, -58],
          ],
          7,
        ),
        ...poly([-60, -44], [-52, -112], [-26, -78], [0, -132], [26, -78], [52, -112], [60, -44]),
      ],
      { x, y, size: s },
    );
  const cuts = (x: number, y: number, s: number): Ink =>
    put(
      [
        ...put(leaf(30, 15, 0.8), { x: -34, y: -2, turn: 84 }),
        ...put(leaf(30, 15, 0.8), { x: 34, y: -2, turn: -84 }),
        ...stroke(
          [
            [-36, -24],
            [-20, -30],
            [-8, -20],
          ],
          6,
        ),
        ...stroke(
          [
            [36, -24],
            [20, -30],
            [8, -20],
          ],
          6,
        ),
        ...stroke(
          [
            [-38, 30],
            [-16, 20],
            [0, 28],
            [16, 20],
            [38, 30],
            [30, 40],
            [0, 34],
            [-30, 40],
            [-38, 30],
          ],
          6,
        ),
        ...times(5, (i) => box(-30 + i * 13, 48, 8, 8)).flat(),
        ...times(5, (i) => oval(-44 + i * 22, -58, 5)).flat(),
      ],
      { x, y, size: s },
    );
  const row = [
    [-4, 0.62],
    [-3, 0.72],
    [-2, 0.84],
    [-1, 0.96],
    [1, 0.96],
    [2, 0.84],
    [3, 0.72],
    [4, 0.62],
    [5, 0.54],
  ] as const;
  const at = (i: number): [number, number] => [
    512 + Math.sign(i) * (Math.abs(i) * 112 - Math.abs(i) * Math.abs(i) * 4),
    470 + Math.abs(i) * 7,
  ];
  c.draw(
    "Ten heads",
    [...row.flatMap(([i, s]) => head(...at(i), s)), ...head(512, 450, 1.5)],
    "#1a1512",
  );
  c.draw(
    "Shoulders",
    round(
      [
        [360, 600],
        [470, 556],
        [610, 556],
        [720, 600],
        [800, 760],
        [780, 1000],
        [300, 1000],
        [280, 760],
      ],
      7,
    ),
    "#1a1512",
  );
  c.draw(
    "Cuts in the faces",
    [...row.flatMap(([i, s]) => cuts(...at(i), s)), ...cuts(512, 450, 1.5)],
    "#f1e6cf",
  );
  c.draw(
    "Cuts in the cloth",
    times(150, () => {
      const [x, y] = [r.from(330, 750), r.from(640, 960)];
      return put(leaf(r.from(24, 50), 8, 0.9), { x, y, turn: (x - 540) * 0.16 + 180 });
    }).flat(),
    "#f1e6cf",
  );
  c.draw(
    "Arrow",
    put(
      [
        ...box(-4, -560, 8, 560),
        ...poly([-26, -540], [0, -620], [26, -540], [0, -556]),
        ...times(5, (i) =>
          poly(
            [0, -60 + i * 16],
            [-26, -40 + i * 16],
            [-26, -28 + i * 16],
            [0, -48 + i * 16],
            [26, -28 + i * 16],
            [26, -40 + i * 16],
          ),
        ).flat(),
      ],
      { x: 90, y: 940, turn: 38 },
    ),
    "#ffc42e",
  );
  c.write("Title", "दशहरा", "Rozha One", 250, [54, 1204, 700], "#1a1512", {
    align: "left",
    lineHeight: 1,
  });
  c.write("Wish", "Burn the\nright things.", "Abril Fatface", 62, [1028, 1132, 420], "#c5281c", {
    align: "right",
    lineHeight: 1,
  });
  c.write("When", "Ramlila Maidan, 9 October, 6 PM", "Lora", 32, [58, 1290, 960], "#1a1512", {
    align: "left",
  });
  c.surface("grain", 0.5);
  return c.ops;
}
