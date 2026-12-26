import { dice, type Ink, oval, type Pt, poly, put, times } from "@arture/assets/pen";
import { card } from "./card";
import { beads, GOLD, petal, wheel } from "./ornament";

const [CREAM, BERRY, INK] = ["#fff6ea", "#d6335c", "#4a1a3a"];
const c = card(1240, 1754, { colors: ["#fff3e6", "#ffe1d3"], angle: 180 });

// light, body and shade of each colour of balloon
const TONES = [
  ["#ff9aa8", "#ee5872", "#c12f52"],
  ["#ffdcd2", "#f9b4a6", "#dd8577"],
  ["#fff6e4", "#fde0b4", "#e2b578"],
  ["#ffe08a", "#f6b93b", "#cf8a1b"],
  ["#a5e0d6", "#4fb3a6", "#2a7f79"],
  ["#ffffff", "#fbeee4", "#dcc3b6"],
];
type Balloon = { x: number; y: number; r: number; turn: number; tone: number };
const { from: between } = dice(11);

// round the top and down both sides, small ones behind and large ones in front
const along = (t: number, out: number): Pt => {
  const a = Math.PI * (1.08 - 1.16 * t);
  return [620 + (548 + out) * Math.cos(a), 700 - (640 + out) * Math.sin(a)];
};
const row = (n: number, small: number, large: number, spread: number, from: number): Balloon[] =>
  times(n, (i) => {
    const t = (i + 0.5) / n;
    const [x, y] = along(t + between(-0.012, 0.012), between(-spread, spread));
    return { x, y, r: between(small, large), turn: between(-24, 24), tone: (i * 5 + from) % 6 };
  });
const corner = (s: 1 | -1): Balloon[] =>
  (
    [
      [590, 1668, 92, 0],
      [470, 1742, 74, 3],
      [606, 1500, 54, 4],
      [520, 1590, 44, 5],
      [386, 1738, 40, 1],
      [610, 1420, 27, 2],
    ] as const
  ).map(([x, y, r, tone]) => ({
    x: 620 + s * x,
    y,
    r,
    turn: s * 12,
    tone: (tone + (s > 0 ? 0 : 4)) % 6,
  }));
const balloons = [
  ...row(19, 46, 62, 60, 1),
  ...row(15, 64, 88, 34, 3),
  ...row(17, 24, 38, 84, 0),
  ...corner(-1),
  ...corner(1),
];
const inside = (b: Balloon, x: number, y: number) => Math.hypot(b.x - x, b.y - y) < b.r * 1.12;

c.draw("Disc", oval(620, 566, 372), "#fbcfc3");
c.draw("Disc ring", oval(620, 566, 396), null, { stroke: { color: "#d9a14c", width: 3 } });

c.group("Balloons", () => {
  for (const b of balloons) {
    const [light, body, shade] = TONES[b.tone]!;
    const knot = poly([-0.1 * b.r, 1.2 * b.r], [0.1 * b.r, 1.2 * b.r], [0, 1.02 * b.r]);
    c.draw(
      "Balloon",
      put([...oval(0, 0, b.r, b.r * 1.12), ...knot], { x: b.x, y: b.y, turn: b.turn }),
      { colors: [light!, body!, shade!], angle: 145 },
    );
  }
  // a shine on every balloon no other one covers there
  const shine = balloons.flatMap((b, i): Ink => {
    const [x, y] = [b.x - b.r * 0.4, b.y - b.r * 0.5];
    if (balloons.slice(i + 1).some((o) => inside(o, x, y))) return [];
    return put(oval(0, 0, b.r * 0.1, b.r * 0.25), { x, y, turn: 38 });
  });
  c.draw("Shine", shine, "#ffffffb3");
});

const side = (x: number, y: number, w: number, h: number, sag: number) =>
  `M${x - w / 2} ${y}V${y + h}A${w / 2} ${sag} 0 0 0 ${x + w / 2} ${y + h}V${y}Z`;
// icing over the edge of a tier, running down in drops of uneven length
const icing = (y: number, w: number, sag: number, n: number, seed: number) => {
  const { next } = dice(seed);
  const step = w / n;
  let d = `M${620 - w / 2} ${y}`;
  for (let i = 0; i < n; i++) {
    const x = 620 - w / 2 + i * step;
    const mid = (i + 0.5) / n - 0.5;
    const low = y + sag * Math.sqrt(1 - 4 * mid * mid) + 14 + next() * 40;
    const r = step / 4;
    d += `L${x} ${low}A${r} ${r} 0 0 0 ${x + 2 * r} ${low}V${low - 16}A${r} ${r} 0 0 1 ${x + 4 * r} ${low - 16}`;
  }
  return `${d}V${y}A${w / 2} ${sag} 0 0 0 ${620 - w / 2} ${y}Z`;
};
const pearls = (y: number, w: number, sag: number, n: number, r: number) =>
  times(n, (i) => {
    const a = (Math.PI * (i + 0.5)) / n;
    return oval(620 - (w / 2) * Math.cos(a), y + sag * Math.sin(a), r);
  }).flat();

c.group("Cake", () => {
  c.draw("Stand foot", "M592 858H648L672 926H568Z", { colors: ["#fff3d6", "#d9a14c"], angle: 90 });
  c.draw("Stand base", oval(620, 930, 118, 18), GOLD);
  c.draw("Plate edge", oval(620, 848, 284, 32), GOLD);
  c.draw("Plate", oval(620, 840, 284, 30), "#fffaf0");
  const tiers = [
    {
      y: 700,
      w: 430,
      h: 128,
      sag: 24,
      fill: ["#e9a99c", "#ffd3c8", "#fbc0b3", "#d98f83"],
      ice: CREAM,
    },
    {
      y: 580,
      w: 310,
      h: 112,
      sag: 18,
      fill: ["#6dbcb0", "#b9e6dd", "#8fd0c5", "#4c9c92"],
      ice: "#fff6ea",
    },
    {
      y: 476,
      w: 200,
      h: 98,
      sag: 13,
      fill: ["#f3d9b0", "#fff6e2", "#fde9c8", "#dcb87f"],
      ice: "#e8506e",
    },
  ];
  tiers.forEach((t, i) => {
    const name = ["Lower", "Middle", "Top"][i];
    c.draw(`${name} tier`, side(620, t.y, t.w, t.h, t.sag), { colors: t.fill, angle: 90 });
    c.draw(`${name} pearls`, pearls(t.y + t.h - 5, t.w - 8, t.sag, 26 - i * 6, 8), "#fffaf0");
    c.draw(`${name} icing`, icing(t.y, t.w, t.sag, 11 - i * 2, 5 + i), t.ice);
    c.draw(`${name} top`, oval(620, t.y, t.w / 2, t.sag), i === 2 ? "#f0697f" : "#fffdf6");
  });
  const flowers: [number, number, number, string][] = [
    [448, 722, 30, "#e8506e"],
    [494, 746, 22, "#f6b93b"],
    [420, 762, 19, "#fffaf0"],
    [748, 604, 26, "#f6b93b"],
    [716, 626, 19, "#e8506e"],
    [766, 640, 16, "#fffaf0"],
  ];
  c.draw(
    "Leaves",
    flowers.flatMap(([x, y, r]) => wheel(3, petal(r * 1.5, r * 0.7, 0.8), { x, y, from: x })),
    "#2f8f7f",
  );
  for (const tone of ["#e8506e", "#f6b93b", "#fffaf0"])
    c.draw(
      "Flowers",
      flowers
        .filter((f) => f[3] === tone)
        .flatMap(([x, y, r]) => wheel(6, petal(r, r * 0.95, 0.1, 0.6), { x, y, from: y })),
      tone,
    );
  c.draw(
    "Flower hearts",
    flowers.flatMap(([x, y, r]) => oval(x, y, r * 0.26)),
    "#b9721a",
  );
  const { next } = dice(4);
  c.draw(
    "Sprinkles",
    times(26, (i) => {
      const y = 748 + next() * 66;
      return put(oval(0, 0, 3, 8), { x: 540 + ((i * 61) % 280), y, turn: next() * 180 });
    }).flat(),
    "#e8506e",
  );
  c.draw("Topper stick", "M616 442H624V480H616Z", GOLD);
});
c.write("Age", "6", "Shrikhand", 168, [614, 434, 200], "#a8620c");

const confetti = (seed: number, s: 1 | -1, make: (x: number, y: number, turn: number) => Ink) => {
  const { next } = dice(seed);
  return times(6, (i) =>
    make(620 + s * (400 + next() * 170), 1200 + i * 32 + next() * 60, next() * 180),
  ).flat();
};
for (const s of [-1, 1] as const)
  c.group("Confetti", () => {
    c.draw(
      "Dots",
      confetti(3 + s, s, (x, y) => oval(x, y, 7)),
      "#f6b93b",
    );
    c.draw(
      "Strips",
      confetti(8 + s, s, (x, y, turn) => put(oval(0, 0, 4, 13), { x, y, turn })),
      "#4fb3a6",
    );
    c.draw(
      "Petals",
      confetti(15 + s, s, (x, y, turn) => put(petal(22, 14), { x, y, turn })),
      "#ee5872",
    );
  });

const TEXT = "Outfit";
c.write("Invitation", "Come and celebrate", TEXT, 42, [620, 1032, 700], INK);
c.write("Name", "Kiara turns six", "Shrikhand", 122, [614, 1164, 1130], BERRY);
c.group("Date and time", () => {
  c.draw("Lines", "M250 1262H494M250 1352H494M746 1262H990M746 1352H990", null, {
    stroke: { color: "#d9a14c", width: 2.6 },
  });
  c.write("Day", "Saturday", TEXT, 42, [372, 1322, 240], INK);
  c.write("Month", "February", TEXT, 36, [620, 1256, 240], INK);
  c.write("Date", "20", "Shrikhand", 104, [614, 1356, 240], BERRY);
  c.write("Time", "4 to 7 pm", TEXT, 42, [868, 1322, 240], INK);
});
c.write("Address", "Clubhouse, Green Meadows\n14 Lake View Road", TEXT, 42, [620, 1450, 820], INK, {
  lineHeight: 1.4,
});
c.write("Phone", "Tell Maya you are coming: 555 0142", TEXT, 36, [620, 1600, 600], "#8a3352");

export default c.ops;
