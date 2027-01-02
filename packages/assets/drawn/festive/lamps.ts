import { bow, box, type Ink, oval, poly, put, round, stroke, times } from "../pen.ts";
import { both, leaf, move, type Paint, wheel } from "./leaf.ts";

// a flame standing on 0,0
export const flame = (h: number, w = h * 0.5): Ink =>
  round(
    [
      [0, 0],
      [-w * 0.34, -h * 0.07],
      [-w * 0.5, -h * 0.28],
      [-w * 0.33, -h * 0.58],
      [-w * 0.04, -h * 0.84],
      [w * 0.05, -h],
      [w * 0.12, -h * 0.8],
      [w * 0.38, -h * 0.52],
      [w * 0.5, -h * 0.27],
      [w * 0.34, -h * 0.07],
    ],
    6,
  );
export const fire = (h: number): Paint => [
  ["#ff9a2e>#f0481d", flame(h)],
  ["#ffd75a>#ffa726", put(flame(h * 0.7), { y: -h * 0.02 })],
  ["#fffbe3", put(flame(h * 0.38), { y: -h * 0.03 })],
];

// a clay lamp, 1000 wide. its colours: clay, shade, light
export function diya([clay, shade, light]: string[] = ["#c4502a", "#8f3116", "#ffc45c"]): Paint {
  const bowl = (top: number, k: number): Ink =>
    round(
      both(
        [
          [500, top + 300 * k],
          [330, top + 285 * k],
          [180, top + 200 * k],
          [70, top + 60 * k],
          [40, top],
          [260, top + 50],
        ],
        500,
      ),
      6,
    );
  return [
    ...move(fire(400), { x: 500, y: 470 }),
    [shade!, oval(500, 470, 455, 62)],
    ["#5b1f0c", oval(500, 466, 400, 42)],
    ["#e9a13a", oval(500, 480, 330, 26)],
    [clay!, bowl(452, 1.15)],
    [shade!, poly([360, 786], [640, 786], [690, 850], [310, 850])],
    [
      light!,
      times(9, (i) =>
        put(leaf(74, 44, 0.6), { x: 180 + i * 80, y: 690 - (i - 4) ** 2 * 8 }),
      ).flat(),
    ],
    ["#fff3d6", times(10, (i) => oval(140 + i * 80, 600 - (i - 4.5) ** 2 * 5, 11)).flat()],
  ];
}

// a paper star lantern with tails, 700 wide
export function lantern(
  [a, b, c, d]: string[] = ["#e23d6d", "#ffb13b", "#15808a", "#ffe9b5"],
): Paint {
  const x = 350;
  const tail = times(9, (i) => {
    const s = (i - 4) * 42;
    const len = 330 - Math.abs(i - 4) * 34;
    return poly(
      [x + s - 15, 560],
      [x + s + 15, 560],
      [x + s + 15, 560 + len],
      [x + s, 535 + len],
      [x + s - 15, 560 + len],
    );
  });
  const p = (dx: number, dy: number) => [x + dx, 340 + dy] as const;
  return [
    ["#7c5a2a", box(x - 3, 0, 6, 110)],
    [b!, tail.filter((_, i) => i % 2 === 0).flat()],
    [a!, tail.filter((_, i) => i % 2).flat()],
    [
      c!,
      [
        ...poly(p(-120, -220), p(-300, 0), p(-120, 220)),
        ...poly(p(120, -220), p(300, 0), p(120, 220)),
      ],
    ],
    [a!, poly(p(-120, -220), p(120, -220), p(120, 220), p(-120, 220))],
    [d!, wheel(8, leaf(104, 54, 0.7), { x, y: 340 })],
    [
      d!,
      [
        ...put(leaf(150, 60, 0.9), { x: x - 245, y: 415 }),
        ...put(leaf(150, 60, 0.9), { x: x + 245, y: 415 }),
      ],
    ],
    [c!, oval(x, 340, 27)],
    [
      b!,
      [
        ...poly(p(-150, -250), p(150, -250), p(120, -212), p(-120, -212)),
        ...poly(p(-120, 212), p(120, 212), p(150, 250), p(-150, 250)),
      ],
    ],
  ];
}

// a brass lamp on a tall foot, 600 by 1400
export function samai(): Paint {
  const [dark, brass, light] = ["#8a4b12", "#dd9a2f", "#ffdf8c"];
  const line = (y: number, w: number, h: number) =>
    round(
      both(
        [
          [300, y],
          [300 - w, y],
          [300 - w, y + h],
          [300, y + h],
        ],
        300,
      ),
      12,
    );
  return [
    [
      brass,
      round(
        both(
          [
            [300, 300],
            [286, 360],
            [262, 470],
            [286, 560],
            [300, 560],
          ],
          300,
        ),
      ),
    ],
    ...[-1, 0, 1].flatMap((s) => move(fire(150), { x: 300 + s * 205, y: 322 - Math.abs(s) * 6 })),
    [dark, oval(300, 322, 262, 34)],
    [
      brass,
      round(
        both(
          [
            [300, 420],
            [170, 396],
            [60, 330],
            [30, 312],
            [150, 340],
          ],
          300,
        ),
      ),
    ],
    [light, oval(300, 322, 200, 12)],
    [brass, box(276, 420, 48, 800)],
    [light, box(286, 420, 12, 800)],
    [dark, [560, 760, 960, 1140].flatMap((y) => line(y, 62, 46))],
    [brass, [610, 810, 1010].flatMap((y) => line(y, 44, 28))],
    [
      brass,
      round(
        both(
          [
            [300, 1180],
            [230, 1210],
            [150, 1290],
            [70, 1370],
            [60, 1400],
            [300, 1400],
          ],
          300,
        ),
        8,
      ),
    ],
    [dark, line(1356, 250, 44)],
  ];
}

// a row of lit lamps, 1600 by 260
export const lampRow = (): Paint =>
  times(7, (i) =>
    move(diya(i % 2 ? ["#b23a55", "#7c1f38", "#ffd27a"] : undefined), {
      x: 20 + i * 226,
      y: 20,
      size: 0.21,
    }),
  ).flat();

// a burning sparkler, 900 square
export function sparkler(c = "#ffcf5a"): Paint {
  const rays = times(46, (i) => {
    const r = 150 + ((i * 97) % 210);
    return put(
      [
        ...stroke(
          [
            [0, -40],
            [0, -r],
          ],
          (t) => 7 * (1 - t) + 1,
        ),
        ...oval(0, -r - 16, 5 + (i % 3) * 2),
      ],
      { x: 400, y: 400, turn: i * 7.83 },
    );
  }).flat();
  return [
    [
      "#6d6a72",
      stroke(
        bow([400, 400], [860, 880], 0.04).map((b) => b.p),
        12,
      ),
    ],
    [c, rays],
    ["#fff6cf", [...wheel(16, leaf(120, 22, 1), { x: 400, y: 400 }), ...oval(400, 400, 40)]],
  ];
}
