import { lampRow, lotus, rod } from "@arture/assets/festive";
import { box, oval, put, round, soft, stroke, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { specks } from "./parts";

// a light in every window
export function gurpurab() {
  const c = card(1080, 1350, { colors: ["#0d1540", "#27276e", "#8a4a6f"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 700], 70, 4, 61, [[120, 30, 840, 290]]), "#fff3d0");
  c.draw("Glow", oval(540, 640, 520), { colors: ["#ffcf6b66", "#ffcf6b00"], radial: true });
  const dome = (x: number, y: number, size: number) =>
    put(
      [
        ...round(
          [
            [0, -190],
            [14, -140],
            [96, -96],
            [120, -20],
            [86, 40],
            [-86, 40],
            [-120, -20],
            [-96, -96],
            [-14, -140],
          ],
          5,
        ),
        ...rod([0, -180], [0, -236], 9),
        ...oval(0, -240, 13),
      ],
      { x, y, size },
    );
  c.draw(
    "Gold hall",
    [
      ...box(250, 600, 580, 300),
      ...dome(540, 584, 0.92),
      ...dome(290, 590, 0.42),
      ...dome(790, 590, 0.42),
      ...dome(390, 590, 0.34),
      ...dome(690, 590, 0.34),
      ...box(230, 590, 620, 26),
      ...box(230, 740, 620, 20),
    ],
    { colors: ["#ffe08f", "#e09a24"], angle: 180 },
  );
  c.draw(
    "Arches",
    [0, 1, 2, 3, 4].flatMap((k) =>
      [
        [300, 810],
        [300, 656],
      ].flatMap(([x, y]) => [
        ...oval(x! + k * 106 + 28, y! + 28, 28),
        ...box(x! + k * 106, y! + 28, 56, 48),
      ]),
    ),
    "#8a3d12",
  );
  c.draw("Water", box(0, 900, 1080, 450), "#151b4d");
  c.draw(
    "Light on water",
    times(13, (k) => soft(540 - (300 - k * 17), 916 + k * 18, 600 - k * 34, 6, 3)).flat(),
    "#ffcf6b",
  );
  c.art("Lamps", lampRow(), { x: 60, y: 1120, size: 0.6 });
  c.write("Title", "ਗੁਰਪੁਰਬ", "Baloo Paaji 2", 190, [540, 190, 1000], "#ffe08f", { weight: 800 });
  c.write("Wish", "ਦੀਆਂ ਲੱਖ ਲੱਖ ਵਧਾਈਆਂ", "Tiro Gurmukhi", 66, [540, 286, 960], "#fff3d6");
  c.write("English", "Happy Gurpurab", "Fraunces", 50, [540, 1310, 900], "#ffe08f");
  return c.ops;
}

// the full moon and a lotus
export function buddha() {
  const c = card(1080, 1350, { colors: ["#f9e7c8", "#f3c9a0"], angle: 180 });
  c.draw("Moon", oval(540, 510, 350), "#fffaf0");
  c.draw(
    "Far line",
    round([
      [-40, 900],
      [200, 800],
      [420, 860],
      [700, 780],
      [1120, 880],
      [1120, 1400],
      [-40, 1400],
    ]),
    "#e0a87c",
  );
  c.draw(
    "Leaf of the tree",
    put(
      [
        ...round([
          [0, -330],
          [60, -200],
          [190, -90],
          [200, 60],
          [90, 170],
          [0, 150],
          [-90, 170],
          [-200, 60],
          [-190, -90],
          [-60, -200],
        ]),
        ...rod([0, 140], [0, 250], 12),
      ],
      { x: 540, y: 470, turn: 180 },
    ),
    "#7a8f3f",
  );
  c.draw(
    "Veins",
    put(
      [
        ...rod([0, -280], [0, 150], 7),
        ...times(4, (i) => [
          ...stroke(
            [
              [0, 110 - i * 70],
              [80, 50 - i * 70],
              [150 - i * 24, -10 - i * 66],
            ],
            5,
          ),
          ...stroke(
            [
              [0, 110 - i * 70],
              [-80, 50 - i * 70],
              [-150 + i * 24, -10 - i * 66],
            ],
            5,
          ),
        ]).flat(),
      ],
      { x: 540, y: 470, turn: 180 },
    ),
    "#c3d07a",
  );
  c.art("Lotus", lotus(["#a8385c", "#e0789a", "#ffdbe3"]), { x: 280, y: 690, size: 0.52 });
  c.write("Title", "बुद्ध पूर्णिमा", "Amita", 150, [540, 1160, 1040], "#6b2a1a");
  c.write(
    "Wish",
    "Peace begins with a quiet breath",
    "Cormorant Garamond",
    56,
    [540, 1286, 960],
    "#8a4a2a",
  );
  return c.ops;
}
