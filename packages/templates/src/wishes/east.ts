import { bloom, dhol, diya, kalash, rod } from "@arture/assets/festive";
import {
  bow,
  box,
  dice,
  hole,
  oval,
  poly,
  put,
  round,
  soft,
  stroke,
  times,
} from "@arture/assets/pen";
import { card } from "../festive/card";
import { HINDI } from "./parts";

// the evening offering, standing in the river
export function chhath() {
  const c = card(1080, 1350, { colors: ["#6b1d4a", "#e2552b", "#ffc14f"], angle: 180 });
  c.draw("Sun", oval(540, 700, 230), "#fff0bd");
  c.draw("River", box(0, 800, 1080, 550), "#5a1d4f");
  const d = dice(5);
  c.draw(
    "Sun on water",
    times(14, (i) => {
      const w = 380 - i * 18 + d.from(-30, 30);
      return soft(540 - w / 2, 812 + i * 24, w, 9, 4);
    }).flat(),
    "#ffc14f",
  );
  c.art("Left cane", [
    [
      "#4a1540",
      [
        ...times(3, (i) => rod([20 + i * 46, 1000], [60 + i * 52, 480 + i * 40], 20)).flat(),
        ...times(9, (i) =>
          put(
            stroke(
              bow([0, 0], [0, -230], i % 2 ? 0.3 : -0.3).map((b) => b.p),
              (t) => 20 * Math.sin(Math.PI * Math.min(1, t + 0.1)) + 1,
            ),
            { x: 60 + (i % 3) * 52, y: 480 + (i % 3) * 40, turn: -60 + i * 16 },
          ),
        ).flat(),
      ],
    ],
  ]);
  // a woman from behind, holding up the basket
  c.art("Offering", [
    [
      "#1a0a24",
      [
        ...rod([448, 900], [404, 760], 40, true),
        ...rod([404, 770], [446, 630], 34, true),
        ...rod([632, 900], [676, 760], 40, true),
        ...rod([676, 770], [634, 630], 34, true),
        ...oval(540, 756, 60, 70),
        ...oval(540, 800, 46, 50),
        ...round(
          [
            [508, 800],
            [572, 800],
            [590, 850],
            [668, 880],
            [650, 1000],
            [628, 1060],
            [676, 1180],
            [404, 1180],
            [452, 1060],
            [430, 1000],
            [412, 880],
            [490, 850],
          ],
          6,
        ),
      ],
    ],
    [
      "#c4231f",
      [
        ...round(
          [
            [476, 860],
            [560, 850],
            [668, 1180],
            [560, 1180],
          ],
          4,
        ),
      ],
    ],
    [
      "#f0a63c",
      round(
        [
          [370, 560],
          [710, 560],
          [664, 634],
          [416, 634],
        ],
        6,
      ),
    ],
    ["#ffd98a", [...oval(450, 546, 36), ...oval(590, 540, 40), ...oval(650, 552, 26)]],
    ["#e2552b", [...oval(520, 532, 42), ...oval(620, 530, 24)]],
  ]);
  c.art("Lamp", diya(), { x: 90, y: 1090, size: 0.22 });
  c.art("Second lamp", diya(), { x: 790, y: 1100, size: 0.18 });
  c.write("Title", "छठ महापर्व", "Rozha One", 176, [540, 220, 1040], "#fff0bd");
  c.write("Wish", "की हार्दिक शुभकामनाएँ", HINDI, 62, [540, 318, 960], "#ffe0b0");
  c.write("English", "Happy Chhath Puja", "Fraunces", 48, [540, 1290, 900], "#ffc14f");
  return c.ops;
}

// drum and woven border for bihu
export function bihu() {
  const c = card(1080, 1350, "#fffaf0");
  const weave = (y: number, turn: number) =>
    times(18, (i) =>
      put(
        [
          ...poly([0, -44], [26, 0], [0, 44], [-26, 0]),
          ...hole(poly([0, -20], [11, 0], [0, 20], [-11, 0])),
          ...rod([0, -44], [0, -78], 8),
          ...rod([0, -66], [-16, -84], 7),
          ...rod([0, -66], [16, -84], 7),
        ],
        { x: 30 + i * 60, y, turn },
      ),
    ).flat();
  c.draw(
    "Top border",
    [...box(0, 0, 1080, 40), ...weave(160, 0), ...box(0, 226, 1080, 14)],
    "#c4161c",
  );
  c.draw(
    "Lower border",
    [...box(0, 1310, 1080, 40), ...weave(1190, 180), ...box(0, 1110, 1080, 14)],
    "#c4161c",
  );
  c.draw("Sun", oval(540, 580, 260), "#ffc22e");
  c.art("Drum", dhol(["#c4161c", "#fff3d6", "#111111", "#ffb627"]), {
    x: 280,
    y: 400,
    size: 0.54,
    turn: -14,
  });
  c.write("Title", "ৰঙালী বিহুৰ শুভেচ্ছা", "Tiro Bangla", 104, [540, 960, 1040], "#111111");
  c.write("Wish", "Happy Bohag Bihu", "Abril Fatface", 72, [540, 1062, 900], "#c4161c");
  return c.ops;
}

// golden shower flowers and the first sight of the year
export function vishu() {
  const c = card(1080, 1350, "#fff6d8");
  const d = dice(12);
  const sprays: string[] = ["#ffc400", "#ffd84a"];
  c.group("Golden shower", () => {
    for (let i = 0; i < 9; i++) {
      const long = 330 + ((i * 97) % 260);
      const x = 60 + i * 120;
      c.draw("Stem", rod([x, -10], [x + 14, long], 6), "#7a8f2a");
      for (const [k, fill] of sprays.entries())
        c.draw(
          "Flowers",
          times(7, (j) =>
            bloom(
              x + 7 + d.from(-46, 46) * (1 - j / 9),
              30 + (j + k * 0.5) * (long / 7),
              40 - j * 2.6,
              5,
              0.34,
              j * 20,
            ),
          ).flat(),
          fill,
        );
    }
  });
  c.art("Pot", kalash(["#d99a2b", "#96600f", "#ffe08f"]), { x: 340, y: 590, size: 0.46 });
  c.art("Left lamp", diya(["#d99a2b", "#96600f", "#ffe08f"]), { x: 60, y: 850, size: 0.27 });
  c.art("Right lamp", diya(["#d99a2b", "#96600f", "#ffe08f"]), { x: 750, y: 850, size: 0.27 });
  c.draw("Table", box(0, 1020, 1080, 330), "#8c1230");
  c.write("Title", "വിഷു ആശംസകൾ", "Manjari", 110, [540, 1174, 1020], "#ffd84a", { weight: 700 });
  c.write(
    "Wish",
    "May the first thing you see be golden",
    "Geist",
    38,
    [540, 1270, 960],
    "#fff6d8",
  );
  return c.ops;
}
