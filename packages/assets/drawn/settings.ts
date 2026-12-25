import { H, land, type Paint, scene, W } from "./land.ts";
import { bow, box, type Ink, oval, type Pt, poly, round, spin, stroke, times } from "./pen.ts";
import type { Art } from "./types.ts";

const spokes = (x: number, y: number, r: number, n: number): Ink =>
  times(n, (i) =>
    poly(
      spin((i * 360) / n - 90 / n, 80, x, y),
      spin((i * 360) / n - 90 / n, r, x, y),
      spin((i * 360) / n + 90 / n, r, x, y),
      spin((i * 360) / n + 90 / n, 80, x, y),
    ),
  ).flat();
export const SETTINGS: Art[] = [
  scene("retro sunset stripes", "seventies stripes sun vintage music surf poster", [
    ["#f7ead2", box(0, 0, W, H)],
    ...["#7a2e2a", "#b8442f", "#df6b35", "#eb9a43", "#f2c66a"].map((c, i): Paint[number] => [
      c,
      oval(800, 1000, 760 - i * 130),
    ]),
    ["#f7ead2", oval(800, 1000, 110)],
  ]),
  scene(
    "retro waves",
    "seventies wavy lines groovy flowing hippie poster",
    ["#f4e6cb", "#eab35e", "#dd7440", "#a83e32", "#4c2a35"].map((c, i): Paint[number] => [
      c,
      i
        ? land(times(9, (k) => 90 + i * 180 + Math.sin(k * 1.35 + i * 0.35) * 95))
        : box(0, 0, W, H),
    ]),
  ),
  scene("cut paper shapes", "abstract organic boho modern art collage", [
    ["#f3ebdd", box(0, 0, W, H)],
    [
      "#d9764a",
      round(
        [
          [80, 60],
          [430, 20],
          [560, 260],
          [380, 470],
          [120, 400],
          [20, 230],
        ],
        5,
      ),
    ],
    [
      "#2f5d50",
      round(
        [
          [1180, 560],
          [1480, 520],
          [1640, 760],
          [1480, 1010],
          [1210, 970],
          [1080, 760],
        ],
        5,
      ),
    ],
    [
      "#eec07b",
      round(
        [
          [1080, 40],
          [1330, 60],
          [1400, 260],
          [1230, 380],
          [1020, 280],
        ],
        5,
      ),
    ],
    [
      "#24406b",
      round(
        [
          [210, 640],
          [470, 600],
          [610, 800],
          [470, 1000],
          [210, 960],
          [90, 800],
        ],
        5,
      ),
    ],
    [
      "#f3ebdd",
      times(6, (i) =>
        stroke(
          bow([210 + i * 52, 660], [250 + i * 52, 940], 0.12, 6).map((l) => l.p),
          8,
        ),
      ).flat(),
    ],
    [
      "#24406b",
      times(5, (i) =>
        stroke(
          [
            [1140 + i * 46, 110],
            [1130 + i * 46, 210],
            [1150 + i * 46, 300],
          ],
          7,
        ),
      ).flat(),
    ],
  ]),
  scene("geometric tiles", "bauhaus grid modern abstract colourful pattern", [
    ["#f2e9d8", box(0, 0, W, H)],
    ...["#d9482f", "#24406b", "#f0b63f", "#1f1d1a", "#7fa7a0"].map((c, k): Paint[number] => [
      c,
      times(40, (i) => {
        const [x, y] = [(i % 8) * 200, Math.floor(i / 8) * 200];
        if ((i * 7 + Math.floor(i / 8) * 3) % 5 !== k) return [];
        const kind = (i * 11 + 3) % 6;
        if (kind === 0) return oval(x + 100, y + 100, 100);
        if (kind === 1) return poly([x, y], [x + 200, y + 200], [x, y + 200]);
        if (kind === 2)
          return [
            {
              at: [x, y] as Pt,
              to: [
                [
                  [x + 110, y],
                  [x + 200, y + 90],
                  [x + 200, y + 200],
                ],
                [
                  [x + 200, y + 200],
                  [x, y + 200],
                  [x, y + 200],
                ],
                [
                  [x, y + 200],
                  [x, y],
                  [x, y],
                ],
              ] as const,
            },
          ].map((o) => ({ at: o.at, to: [...o.to] }));
        if (kind === 3) return box(x, y, 200, 200);
        if (kind === 4) return times(4, (n) => box(x, y + n * 50, 200, 25)).flat();
        return [...oval(x + 50, y + 50, 50), ...oval(x + 150, y + 150, 50)];
      }).flat(),
    ]),
  ]),
  scene("circus tent sky", "carnival fair show kids party stripes rays", [
    ["#f7e7c6", box(0, 0, W, H)],
    ["#f0cf8e", spokes(800, 620, 1400, 20)],
    ["#d9482f", poly([800, 200], [1340, 560], [260, 560])],
    [
      "#fff6e2",
      times(4, (i) => poly([800, 200], [320 + i * 270, 560], [455 + i * 270, 560])).flat(),
    ],
    ["#b23723", box(300, 560, 1000, 380)],
    ["#fff6e2", times(5, (i) => box(400 + i * 200, 560, 100, 380)).flat()],
    ["#7f2217", poly([800, 560], [930, 940], [670, 940])],
    [
      "#24406b",
      [
        ...times(11, (i) => oval(300 + i * 100, 562, 50, 36)).flat(),
        ...poly([800, 90], [900, 126], [800, 162]),
        ...box(796, 90, 8, 116),
      ],
    ],
    ["#5f7f5a", land([930, 920, 935, 920, 930, 920, 930])],
  ]),
  scene("shop front", "store cafe bakery opening awning street window", [
    ["#dfe7df", box(0, 0, W, H)],
    ["#c9d4c8", times(9, (i) => box(0, i * 100, W, 4)).flat()],
    ["#2f5d50", box(240, 250, 1120, 690)],
    ["#24483e", box(240, 250, 1120, 130)],
    ["#f3dfb4", [...box(300, 520, 560, 330), ...box(960, 520, 320, 420)]],
    ["#ffffff66", [...poly([340, 850], [520, 520], [610, 520], [430, 850])]],
    ["#24483e", [...box(574, 520, 12, 330), ...box(1112, 520, 12, 420)]],
    [
      "#f7f1e2",
      times(10, (i) => [
        ...box(220 + i * 116, 390, 58, 100),
        ...oval(249 + i * 116, 490, 29, 26),
      ]).flat(),
    ],
    [
      "#d9604a",
      times(10, (i) => [
        ...box(278 + i * 116, 390, 58, 100),
        ...oval(307 + i * 116, 490, 29, 26),
      ]).flat(),
    ],
    ["#b98b53", [...box(360, 870, 120, 70), ...box(680, 870, 120, 70)]],
    ["#4f8a55", [...oval(420, 820, 70, 62), ...oval(740, 820, 70, 62)]],
    ["#9aa79b", box(0, 940, W, 70)],
  ]),
  scene("stage curtains", "theatre show cinema comedy awards spotlight night", [
    ["#2a1420", box(0, 0, W, H)],
    ["#f6e3b055", poly([700, 0], [900, 0], [1180, 900], [420, 900])],
    ["#f6e3b0", oval(800, 890, 390, 56)],
    ["#a52a2a", [...land2(-40, 430, 1), ...land2(1170, 430, -1)]],
    [
      "#7f1d22",
      [0, 1].flatMap((s) =>
        times(5, (i) =>
          stroke(
            [
              [s ? 1590 - i * 84 : 10 + i * 84, 0],
              [s ? 1596 - i * 80 : 4 + i * 80, 500],
              [s ? 1600 - i * 62 : i * 62, 960],
            ],
            16,
          ),
        ).flat(),
      ),
    ],
    ["#a52a2a", times(9, (i) => oval(89 + i * 178, 60, 98, 130)).flat()],
    ["#d9a441", times(9, (i) => oval(89 + i * 178, 184, 60, 9)).flat()],
    ["#4a2430", box(0, 930, W, 90)],
  ]),
];
function land2(x: number, w: number, s: 1 | -1): Ink {
  const X = (v: number) => (s > 0 ? x + v : x + w - v);
  const pts: Pt[] = [
    [X(0), -20],
    [X(w), -20],
    [X(w * 0.98), 420],
    [X(w * 0.72), 700],
    [X(w * 0.86), 960],
    [X(0), 960],
  ];
  return poly(...(s > 0 ? pts : pts.reverse()));
}
