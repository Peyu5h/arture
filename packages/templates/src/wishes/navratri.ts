import { leaf, wheel } from "@arture/assets/festive";
import { hole, oval, type Pt, soft } from "@arture/assets/pen";
import { card } from "../festive/card";

const _NINE = [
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
