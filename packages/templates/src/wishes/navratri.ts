import {
  bloom,
  dandiya,
  diya,
  frill,
  leaf,
  lotus,
  rays,
  trishul,
  wheel,
} from "@arture/assets/festive";
import { box, hole, oval, type Pt, put, soft, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { HINDI, paperRounds } from "./parts";

const NINE = [
  "#f5b81f",
  "#2f9e44",
  "#8d99a6",
  "#f2711c",
  "#f7f3ea",
  "#d6202c",
  "#2457c5",
  "#e84a8a",
  "#7b2fa0",
];

// two sticks over mirror work
export function garba() {
  const c = card(1080, 1350, "#1b1046");
  const at = { x: 540, y: 560 };
  c.group("Mirror work", () => {
    c.draw("Outer petals", wheel(36, leaf(110, 84, 0.7), { ...at, r: 476 }), "#e4344a");
    c.draw("Gold petals", wheel(36, leaf(66, 40, 0.7), { ...at, r: 482 }), "#ffc94a");
    c.draw("Ground", frill(48, 474, at.x, at.y), "#0f7173");
    c.draw("Mirrors", wheel(24, bloom(0, 0, 32, 8, 0.24), { ...at, r: 414 }), "#ffc94a");
    c.draw("Mirror glass", wheel(24, oval(0, 0, 17), { ...at, r: 414 }), "#f5fbff");
    c.draw("Pink band", frill(40, 356, at.x, at.y), "#e84a8a");
    c.draw("Cream band", oval(at.x, at.y, 322), "#fff3d6");
  });
  c.art("Sticks", dandiya(["#d6202c", "#ffb627"]), { x: 108, y: 128, size: 0.96 });
  c.draw("Plate", oval(at.x, at.y, 236), "#fff3d6");
  c.write("Title", "ગરબા", "Shrikhand", 168, [540, 582, 460], "#b3164e");
  c.write("Night", "NIGHT", "Archivo Black", 54, [540, 668, 400], "#1b1046", { spacing: 14 });
  c.write("Wish", "નવરાત્રિની હાર્દિક શુભકામનાઓ", "Rasa", 64, [540, 1190, 1000], "#ffe7b0");
  c.write("Small line", "Nine nights, one circle", "Geist", 36, [540, 1262, 900], "#c9bdf2");
  return c.ops;
}

// nine colours for nine nights
export function nine() {
  const c = card(1080, 1080, "#f7f3ea");
  for (const [i, fill] of NINE.entries())
    c.draw(`Night ${i + 1}`, box(i * 120, 0, 120, 1080), fill);
  c.draw(
    "Lotus edges",
    times(9, (i) => put(leaf(150, 76, 0.8), { x: 60 + i * 120, y: 1040 })).flat(),
    "#ffffffcc",
  );
  c.draw("Label", soft(110, 330, 860, 380, 28), "#1f1236");
  c.write("Title", "शुभ नवरात्रि", "Amita", 150, [540, 540, 820], "#fff3d6");
  c.write(
    "Wish",
    "Nine nights of colour, music and light",
    "Geist",
    36,
    [540, 632, 800],
    "#ffc94a",
  );
  return c.ops;
}

// a trident rising from a lotus under a red sun
export function shakti() {
  const c = card(1080, 1920, { colors: ["#7c0d22", "#c0182b", "#f0622d"], angle: 180 });
  c.draw("Beams", rays(30, 1700, 540, 900), "#ffd98a14");
  c.draw("Sun", oval(540, 900, 380), "#ffb13b");
  c.draw("Inner sun", oval(540, 900, 320), "#ffd061");
  c.art("Trident", trishul(["#fff6e0", "#8c1a25"]), { x: 330, y: 470, size: 0.7 });
  c.art("Lotus", lotus(["#8c1230", "#e0457b", "#ffd0dd"]), { x: 90, y: 1060, size: 0.9 });
  c.write("Title", "जय माता दी", "Rozha One", 180, [540, 300, 1000], "#fff3d6");
  c.write("Wish", "नवरात्रि की हार्दिक शुभकामनाएँ", HINDI, 60, [540, 1744, 980], "#fff3d6");
  return c.ops;
}

// the goddess on red, for bengal
export function pujo() {
  const c = card(1080, 1350, "#b5121b");
  c.draw(
    "Chalk pattern",
    [
      ...wheel(40, leaf(70, 40, 0.7), { x: 540, y: 560, r: 470 }),
      ...wheel(60, oval(0, 0, 7), { x: 540, y: 560, r: 560 }),
    ],
    "#ffffff",
  );
  c.draw("Chalk ring", [...oval(540, 560, 462), ...hole(oval(540, 560, 454))], "#ffffff");
  c.draw(
    "Chalk corners",
    (
      [
        [0, 0],
        [1080, 0],
        [0, 1350],
        [1080, 1350],
      ] as Pt[]
    ).flatMap(([x, y]) => [
      ...wheel(24, leaf(80, 40, 0.8), { x, y, r: 130 }),
      ...wheel(24, oval(0, 0, 6), { x, y, r: 228 }),
    ]),
    "#ffffff",
  );
  c.picture("Durga", "/templates/durga.webp", [226, 180, 628, 840]);
  c.draw("Ground", soft(150, 1010, 780, 250, 24), "#ffffff");
  c.write("Title", "শারদ শুভেচ্ছা", "Galada", 128, [540, 1142, 740], "#b5121b");
  c.write("Wish", "দুর্গাপুজোর আন্তরিক শুভেচ্ছা", "Tiro Bangla", 44, [540, 1214, 720], "#7a0c12");
  return c.ops;
}

// a story with room for a picture of you in your dancing clothes
export function dance() {
  const c = card(1080, 1920, "#ffc22e");
  paperRounds(
    c,
    [540, 790],
    [
      [560, 38, "#f2711c"],
      [490, 36, "#d6202c"],
    ],
  );
  c.draw("Photo edge", oval(540, 790, 424), "#fff3d6");
  c.photo("woman", [140, 390, 800, 800], CUT.round, "#7b2fa0");
  c.draw("Mirrors", wheel(28, bloom(0, 0, 26, 8, 0.24), { x: 540, y: 790, r: 462 }), "#fff3d6");
  c.draw("Glass", wheel(28, oval(0, 0, 12), { x: 540, y: 790, r: 462 }), "#7b2fa0");
  c.art("Left lamp", diya(), { x: 60, y: 1690, size: 0.24 });
  c.art("Right lamp", diya(), { x: 780, y: 1690, size: 0.24 });
  c.write("Title", "Shubh\nNavratri", "Abril Fatface", 140, [540, 1520, 1000], "#7c0d22", {
    lineHeight: 0.98,
  });
  c.write("Gujarati", "શુભ નવરાત્રી", "Shrikhand", 92, [540, 130, 900], "#7c0d22");
  c.write("Name", "Ananya, all nine nights", "Geist", 42, [540, 1790, 560], "#7c0d22");
  return c.ops;
}
