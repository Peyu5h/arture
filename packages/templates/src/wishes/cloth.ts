import { beads, leaf, wheel } from "@arture/assets/festive";
import {
  box,
  dice,
  hole,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  stroke,
  times,
} from "@arture/assets/pen";
import { card } from "../festive/card";
import { loops } from "../festive/kolam";

// rice powder on a red oxide floor
export function kolam() {
  const c = card(1080, 1350, "#8f2318");
  c.surface("paper", 0.9);
  c.surface("grain", 0.5);
  const { line, dots } = loops(11, 11, 21);
  const at = { x: 90, y: 130, size: 0.9 };
  c.draw("Kolam", put(line, at), "#fff9ee", {
    shadow: { x: 0, y: 2, blur: 5, color: "#3d080499" },
  });
  c.draw("Dots", put(dots, at), "#fff9ee");
  c.write("Title", "இனிய பொங்கல்\nநல்வாழ்த்துகள்", "Tiro Tamil", 78, [540, 1206, 1000], "#ffe2a8", {
    lineHeight: 1.2,
  });
  return c.ops;
}

// cotton the colour of milk, one woven gold edge, and almost no words
export function kasavu() {
  const c = card(1080, 1350, "#f8f1e1");
  const r = dice(5);
  c.draw(
    "Weave across",
    times(270, (i) => box(0, i * 5, 1080, r.from(0.8, 2.2))).flat(),
    "#cdbb9340",
  );
  c.draw(
    "Weave down",
    times(216, (i) => box(i * 5, 0, r.from(0.8, 2.2), 1350)).flat(),
    "#cdbb9333",
  );
  const gold = { colors: ["#a87722", "#e7c670", "#b98a2e", "#f0d88e", "#a87722"], angle: 90 };
  c.draw(
    "Gold edge",
    [
      ...box(700, 0, 250, 1350),
      ...box(672, 0, 10, 1350),
      ...box(968, 0, 10, 1350),
      ...box(650, 0, 4, 1350),
      ...box(996, 0, 4, 1350),
    ],
    gold,
  );
  const motif: Ink = [
    ...poly([0, -84], [60, 0], [0, 84], [-60, 0]),
    ...hole(poly([0, -66], [47, 0], [0, 66], [-47, 0])),
    ...times(4, (i) => put(leaf(34, 22, 0.3), { turn: i * 90 })).flat(),
  ];
  c.draw(
    "Woven motif",
    times(8, (i) => [
      ...put(motif, { x: 825, y: 90 + i * 168 }),
      ...[-98, 98].flatMap((x) => put(motif, { x: 825 + x, y: 6 + i * 168, size: 0.5 })),
    ]).flat(),
    "#7d1f1a",
  );
  c.draw("Threads over the gold", times(450, (i) => box(700, i * 3, 250, 1)).flat(), "#5c3a0a33");
  c.draw("Fold", box(560, 0, 90, 1350), { colors: ["#7a643000", "#7a643038"], angle: 90 });
  c.write("Title", "ഓണം", "Manjari", 190, [64, 300, 560], "#7d1f1a", { align: "left" });
  c.write("Wish", "Happy Onam", "Cormorant Garamond", 74, [70, 420, 520], "#4b3415", {
    align: "left",
    italic: true,
  });
  c.write(
    "From",
    "With love from the\nNair household, Thrissur",
    "Cormorant Garamond",
    40,
    [70, 1210, 520],
    "#4b3415",
    { align: "left", lineHeight: 1.25 },
  );
  return c.ops;
}

// hand block printing: indigo and madder stamps, each one a hair off its mark
export function block() {
  const c = card(1080, 1080, "#16284f");
  const r = dice(9);
  const stars: Ink = [];
  const petals: Ink = [];
  const small: Ink = [];
  for (let y = 0; y <= 6; y++)
    for (let x = 0; x <= 6; x++) {
      const at = {
        x: x * 180 + r.from(-3, 3),
        y: y * 180 + r.from(-3, 3),
        turn: r.from(-1.5, 1.5),
      };
      stars.push(...put([...wheel(8, leaf(74, 34, 0.4)), ...hole(oval(0, 0, 15))], at));
      petals.push(...put([...wheel(8, leaf(48, 12, 0.4)), ...oval(0, 0, 11)], at));
      const mid = { x: at.x + 90, y: at.y + 90, turn: at.turn };
      stars.push(...put([...beads(12, 54, 6), ...wheel(4, leaf(40, 26, 0.2))], mid));
      small.push(...put([...beads(12, 38, 4), ...oval(0, 0, 8)], mid));
      for (const turn of [0, 90])
        small.push(...put(times(5, (i) => oval(0, -58 - i * 16, 4)).flat(), { ...at, turn }));
    }
  c.draw("Madder print", stars, "#b8322b");
  c.draw("White resist", petals, "#f4ead2");
  c.draw("Small print", small, "#f4ead2");
  c.surface("paper", 0.8);
  c.draw("Label", "M170 330H910V750H170Z", "#f4ead2", {
    shadow: { x: 0, y: 14, blur: 34, color: "#060d1f99" },
  });
  c.draw("Label line", "M195 355H885V725H195Z", null, { stroke: { color: "#b8322b", width: 10 } });
  c.write("Title", "रक्षाबंधन", "Rozha One", 156, [540, 556, 680], "#16284f");
  c.write(
    "Wish",
    "One thread, a hundred old fights forgiven",
    "Cormorant Garamond",
    38,
    [540, 650, 640],
    "#b8322b",
    { italic: true },
  );
  return c.ops;
}
